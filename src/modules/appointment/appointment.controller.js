// appointment.controller.js
const appointmentService = require('./appointment.service');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse, paginationMeta } = require('../../utils/apiResponse');
const MESSAGES = require('../../constants/messages');

const bookAppointment = asyncHandler(async (req, res) => {
  const { vendorId, date, timeSlot, serviceName, userNotes } = req.body;
  const appt = await appointmentService.bookAppointment({
    userId: req.user._id, vendorId, date, timeSlot, serviceName, userNotes,
  });
  return ApiResponse.created(res, MESSAGES.APPOINTMENT_BOOKED, { appointment: appt });
});

const getMyAppointments = asyncHandler(async (req, res) => {
  const { appointments, total, page, limit } = await appointmentService.getMyAppointments({
    userId: req.user._id.toString(), role: req.userRole, query: req.query,
  });
  return ApiResponse.success(res, MESSAGES.APPOINTMENTS_FETCHED, { appointments }, 200,
    paginationMeta({ total, page, limit }));
});

const getAppointmentById = asyncHandler(async (req, res) => {
  const appt = await appointmentService.getAppointmentById(
    req.params.id, req.user._id.toString(), req.userRole,
  );
  return ApiResponse.success(res, MESSAGES.APPOINTMENT_FETCHED, { appointment: appt });
});

const updateStatus = asyncHandler(async (req, res) => {
  const appt = await appointmentService.updateStatus(
    req.params.id, req.body, req.user._id.toString(), req.userRole,
  );
  return ApiResponse.success(res, MESSAGES.APPOINTMENT_UPDATED || 'Appointment updated.', { appointment: appt });
});

const rescheduleRequest = asyncHandler(async (req, res) => {
  const appt = await appointmentService.rescheduleRequest(
    req.params.id, req.body, req.user._id.toString(), req.userRole,
  );
  return ApiResponse.success(res, MESSAGES.APPOINTMENT_RESCHEDULED, { appointment: appt });
});

const getAvailableSlots = asyncHandler(async (req, res) => {
  const { vendorId, date } = req.query;
  const mongoose = require('mongoose');
  if (!vendorId || !date) throw require('../../utils/AppError').badRequest('vendorId and date are required.');
  // FIX M-8: Validate vendorId is a valid ObjectId before DB call
  if (!mongoose.isValidObjectId(vendorId)) {
    throw require('../../utils/AppError').badRequest('Invalid vendorId format.');
  }
  // Validate date is parseable
  const parsedDate = new Date(date);
  if (isNaN(parsedDate.getTime())) {
    throw require('../../utils/AppError').badRequest('Invalid date format. Use ISO 8601 (YYYY-MM-DD).');
  }
  const slots = await appointmentService.getAvailableSlots(vendorId, parsedDate);
  return ApiResponse.success(res, 'Slots fetched.', slots);
});

const getAllAppointments = asyncHandler(async (req, res) => {
  const { appointments, total, page, limit } = await appointmentService.getAllAppointments({ query: req.query });
  return ApiResponse.success(res, MESSAGES.APPOINTMENTS_FETCHED, { appointments }, 200,
    paginationMeta({ total, page, limit }));
});

module.exports = {
  bookAppointment, getMyAppointments, getAppointmentById,
  updateStatus, rescheduleRequest, getAvailableSlots, getAllAppointments,
};
