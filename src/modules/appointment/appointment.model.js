const mongoose = require('mongoose');
const { APPOINTMENT_STATUS } = require('../../constants/enums');

const appointmentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
    service: {
      name: { type: String, default: '' },
      price: { type: Number, default: 0 },
      duration: { type: Number, default: 30 },
    },
    date: { type: Date, required: [true, 'Appointment date is required.'] },
    timeSlot: {
      start: { type: String, required: [true, 'Start time is required.'] },
      end: { type: String, required: [true, 'End time is required.'] },
    },
    status: {
      type: String,
      enum: Object.values(APPOINTMENT_STATUS),
      default: APPOINTMENT_STATUS.PENDING,
    },
    statusHistory: [
      {
        status: String,
        changedAt: { type: Date, default: Date.now },
        changedBy: { type: mongoose.Schema.Types.ObjectId },
        byModel: { type: String, enum: ['User', 'Vendor', 'AdminUser'] },
        note: { type: String, default: '' },
      },
    ],
    consultationFee: { type: Number, default: 0 },
    userNotes: { type: String, default: '', maxlength: 500 },
    vendorNotes: { type: String, default: '', maxlength: 500 },
    adminNotes: { type: String, default: '' },
    cancellationReason: { type: String, default: '' },
    rescheduleRequest: {
      requestedDate: { type: Date, default: null },
      requestedSlot: { start: { type: String, default: '' }, end: { type: String, default: '' } },
      requestedBy: { type: String, enum: ['user', 'vendor', ''], default: '' },
    },
    payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', default: null },
    isPaid: { type: Boolean, default: false },
    reminderSent: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

appointmentSchema.index({ user: 1, date: -1 });
appointmentSchema.index({ vendor: 1, date: -1 });
appointmentSchema.index({ status: 1 });
// FIX L-4: { date: 1 } kept only for the cron reminder query which filters by date alone
// (no vendor/user filter). Evaluated against compound indexes — standalone covers this case.
appointmentSchema.index({ date: 1, status: 1, reminderSent: 1 });

// FIX C-4: Unique constraint to prevent double-booking at the DB level.
// Partial filter ensures the constraint only applies to active (non-cancelled/completed) bookings.
// This makes the TOCTOU window safe — the DB rejects duplicate slot inserts atomically.
appointmentSchema.index(
  { vendor: 1, date: 1, 'timeSlot.start': 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['pending', 'approved', 'rescheduled'] },
    },
    name: 'vendor_slot_unique',
  }
);

const Appointment = mongoose.model('Appointment', appointmentSchema);
module.exports = Appointment;
