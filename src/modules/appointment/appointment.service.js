const appointmentRepo = require('./appointment.repository');
const vendorRepo = require('../vendor/vendor.repository');
const { parsePagination, parseSort } = require('../../utils/pagination');
const AppError = require('../../utils/AppError');
const MESSAGES = require('../../constants/messages');
const { APPOINTMENT_STATUS, ROLES } = require('../../constants/enums');
const { sendAppointmentNotificationEmail } = require('../../utils/emailService');
const logger = require('../../utils/logger');

const SORT_WHITELIST = { date: 1, createdAt: 1, status: 1 };

class AppointmentService {
  async bookAppointment({ userId, vendorId, date, timeSlot, serviceName, userNotes }) {
    // Validate vendor
    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor || vendor.status !== 'approved') {
      throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);
    }

    // FIX C-4: Pre-check for UX (fast fail), but the DB unique index is the real guard.
    const conflict = await appointmentRepo.checkSlotAvailability(vendorId, date, timeSlot.start);
    if (conflict) throw AppError.conflict(MESSAGES.APPOINTMENT_SLOT_TAKEN);

    // Resolve service info
    const matchedService = vendor.services?.find(
      (s) => s.name.toLowerCase() === serviceName?.toLowerCase() && s.isActive
    );

    let appointment;
    try {
      appointment = await appointmentRepo.create({
      user: userId,
      vendor: vendorId,
      date: new Date(date),
      timeSlot,
      service: matchedService
        ? { name: matchedService.name, price: matchedService.price, duration: matchedService.duration }
        : { name: serviceName || '', price: vendor.consultationFee, duration: 30 },
      consultationFee: matchedService?.price ?? vendor.consultationFee,
      userNotes,
      statusHistory: [{ status: APPOINTMENT_STATUS.PENDING, byModel: 'User', changedBy: userId }],
      });
    } catch (err) {
      if (err.code === 11000) throw AppError.conflict(MESSAGES.APPOINTMENT_SLOT_TAKEN);
      throw err;
    }

    await vendorRepo.incrementAppointmentCount(vendorId);

    // Notify vendor
    if (vendor.notificationPreferences?.email) {
      sendAppointmentNotificationEmail(vendor.email, vendor.doctorName, {
        status: 'requested',
        date: new Date(date).toDateString(),
        time: timeSlot.start,
        vendorName: vendor.clinicName,
      }).catch(() => {});
    }

    return appointment;
  }

  async getAppointmentById(appointmentId, requesterId, requesterRole) {
    const appt = await appointmentRepo.findById(appointmentId);
    if (!appt) throw AppError.notFound(MESSAGES.APPOINTMENT_NOT_FOUND);

    if (requesterRole === ROLES.USER && appt.user?._id.toString() !== requesterId) {
      throw AppError.forbidden(MESSAGES.AUTH_FORBIDDEN);
    }
    if (requesterRole === ROLES.VENDOR && appt.vendor?._id.toString() !== requesterId) {
      throw AppError.forbidden(MESSAGES.AUTH_FORBIDDEN);
    }
    return appt;
  }

  async getMyAppointments({ userId, role, query }) {
    const { page, limit } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);
    const filter =
      role === ROLES.VENDOR
        ? { vendorId: userId, status: query.status, dateFrom: query.dateFrom, dateTo: query.dateTo }
        : { userId, status: query.status, dateFrom: query.dateFrom, dateTo: query.dateTo };
    const { appointments, total } = await appointmentRepo.search({ ...filter, page, limit, sort });
    return { appointments, total, page, limit };
  }

  async updateStatus(appointmentId, { status, note, cancellationReason, vendorNotes }, updaterId, updaterRole) {
    const appt = await appointmentRepo.findById(appointmentId);
    if (!appt) throw AppError.notFound(MESSAGES.APPOINTMENT_NOT_FOUND);

    // Permission guards
    if (updaterRole === ROLES.VENDOR && appt.vendor?._id.toString() !== updaterId) {
      throw AppError.forbidden(MESSAGES.AUTH_FORBIDDEN);
    }
    if (updaterRole === ROLES.USER) {
      if (appt.user?._id.toString() !== updaterId) throw AppError.forbidden(MESSAGES.AUTH_FORBIDDEN);
      if (status !== APPOINTMENT_STATUS.CANCELLED) throw AppError.forbidden('Users can only cancel appointments.');
    }

    const byModel = updaterRole === ROLES.VENDOR ? 'Vendor' : updaterRole === ROLES.USER ? 'User' : 'AdminUser';
    const update = {
      $set: { status, cancellationReason: cancellationReason || '', vendorNotes: vendorNotes || appt.vendorNotes },
      $push: { statusHistory: { status, changedBy: updaterId, byModel, note: note || '' } },
    };
    if (status === APPOINTMENT_STATUS.COMPLETED) update.$set.completedAt = new Date();

    const updated = await appointmentRepo.updateById(appointmentId, update);

    // Notify user
    const user = appt.user;
    if (user?.email) {
      sendAppointmentNotificationEmail(user.email, user.fullName, {
        status,
        date: appt.date.toDateString(),
        time: appt.timeSlot.start,
        vendorName: appt.vendor?.clinicName || '',
      }).catch(() => {});
    }

    return updated;
  }

  async rescheduleRequest(appointmentId, { date, timeSlot }, requesterId, requesterRole) {
    const appt = await appointmentRepo.findById(appointmentId);
    if (!appt) throw AppError.notFound(MESSAGES.APPOINTMENT_NOT_FOUND);

    const requestedBy = requesterRole === ROLES.USER ? 'user' : 'vendor';
    // Guard
    if (requesterRole === ROLES.USER && appt.user?._id.toString() !== requesterId) {
      throw AppError.forbidden(MESSAGES.AUTH_FORBIDDEN);
    }
    if (requesterRole === ROLES.VENDOR && appt.vendor?._id.toString() !== requesterId) {
      throw AppError.forbidden(MESSAGES.AUTH_FORBIDDEN);
    }

    return appointmentRepo.updateById(appointmentId, {
      $set: {
        status: APPOINTMENT_STATUS.RESCHEDULED,
        rescheduleRequest: { requestedDate: new Date(date), requestedSlot: timeSlot, requestedBy },
      },
      $push: {
        statusHistory: {
          status: APPOINTMENT_STATUS.RESCHEDULED,
          changedBy: requesterId,
          byModel: requesterRole === ROLES.USER ? 'User' : 'Vendor',
          note: `Reschedule requested for ${new Date(date).toDateString()} at ${timeSlot.start}`,
        },
      },
    });
  }

  async getAvailableSlots(vendorId, date) {
    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor || vendor.status !== 'approved') throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);

    const dayName = new Date(date).toLocaleDateString('en-US', { weekday: 'long' });
    const workingDay = vendor.workingHours?.find((d) => d.day === dayName && d.isOpen);
    if (!workingDay) return { available: [], booked: [], message: 'Vendor is not available on this day.' };

    const booked = await appointmentRepo.getVendorSlots(vendorId, date);
    const bookedSlots = booked.map((b) => b.timeSlot.start);
    const available = (workingDay.slots || []).filter((s) => !bookedSlots.includes(s));

    return { available, booked: bookedSlots };
  }

  async getAllAppointments({ query }) {
    const { page, limit } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);
    const { appointments, total } = await appointmentRepo.search({
      userId: query.userId,
      vendorId: query.vendorId,
      status: query.status,
      dateFrom: query.dateFrom,
      dateTo: query.dateTo,
      page,
      limit,
      sort,
    });
    return { appointments, total, page, limit };
  }
}

module.exports = new AppointmentService();
