const Appointment = require('./appointment.model');

class AppointmentRepository {
  async create(data) {
    return Appointment.create(data);
  }

  async findById(id) {
    return Appointment.findById(id)
      .populate('user', 'fullName email mobile')
      .populate('vendor', 'clinicName doctorName email mobile address')
      .populate('payment', 'amount status');
  }

  async checkSlotAvailability(vendorId, date, startTime) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    return Appointment.findOne({
      vendor: vendorId,
      date: { $gte: startOfDay, $lte: endOfDay },
      'timeSlot.start': startTime,
      status: { $in: ['pending', 'approved'] },
    });
  }

  async findAll({ query = {}, page = 1, limit = 10, sort = { date: -1 } } = {}) {
    const skip = (page - 1) * limit;
    const [appointments, total] = await Promise.all([
      Appointment.find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('user', 'fullName email mobile')
        .populate('vendor', 'clinicName doctorName')
        .lean(),
      Appointment.countDocuments(query),
    ]);
    return { appointments, total };
  }

  async search({ userId, vendorId, status, dateFrom, dateTo, page, limit, sort }) {
    const filter = {};
    if (userId) filter.user = userId;
    if (vendorId) filter.vendor = vendorId;
    if (status) filter.status = status;
    if (dateFrom || dateTo) {
      filter.date = {};
      if (dateFrom) filter.date.$gte = new Date(dateFrom);
      if (dateTo) filter.date.$lte = new Date(dateTo);
    }
    return this.findAll({ query: filter, page, limit, sort });
  }

  async updateById(id, update) {
    return Appointment.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  }

  async getVendorSlots(vendorId, date) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    return Appointment.find({
      vendor: vendorId,
      date: { $gte: startOfDay, $lte: endOfDay },
      status: { $in: ['pending', 'approved'] },
    }).select('timeSlot status');
  }

  async getUpcomingReminders() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dayAfter = new Date();
    dayAfter.setDate(dayAfter.getDate() + 2);
    return Appointment.find({
      date: { $gte: tomorrow, $lt: dayAfter },
      status: 'approved',
      reminderSent: false,
    })
      .populate('user', 'fullName email mobile')
      .populate('vendor', 'clinicName doctorName email');
  }
}

module.exports = new AppointmentRepository();
