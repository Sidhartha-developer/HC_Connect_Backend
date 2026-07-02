const Joi = require('joi');
const { APPOINTMENT_STATUS } = require('../../constants/enums');

const timeSlotSchema = Joi.object({
  start: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)$/).required().messages({
    'string.pattern.base': 'Time must be in HH:MM format.',
    'any.required': 'Start time is required.',
  }),
  end: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)$/).required().messages({
    'string.pattern.base': 'Time must be in HH:MM format.',
    'any.required': 'End time is required.',
  }),
});

const bookAppointmentSchema = Joi.object({
  vendorId: Joi.string().hex().length(24).required().messages({
    'any.required': 'Vendor ID is required.',
  }),
  date: Joi.date().iso().min('now').required().messages({
    'any.required': 'Appointment date is required.',
    'date.min': 'Appointment date cannot be in the past.',
  }),
  timeSlot: timeSlotSchema.required(),
  serviceName: Joi.string().trim().max(100).allow('').default(''),
  userNotes: Joi.string().trim().max(500).allow('').default(''),
});

const updateStatusSchema = Joi.object({
  status: Joi.string()
    .valid(
      APPOINTMENT_STATUS.APPROVED,
      APPOINTMENT_STATUS.REJECTED,
      APPOINTMENT_STATUS.COMPLETED,
      APPOINTMENT_STATUS.CANCELLED
    )
    .required(),
  note: Joi.string().allow('').max(500).default(''),
  cancellationReason: Joi.string().max(500).when('status', {
    is: APPOINTMENT_STATUS.CANCELLED,
    then: Joi.string().allow('').default(''),
  }),
  vendorNotes: Joi.string().allow('').max(500),
});

const rescheduleRequestSchema = Joi.object({
  date: Joi.date().iso().min('now').required(),
  timeSlot: timeSlotSchema.required(),
});

const appointmentQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  status: Joi.string().valid(...Object.values(APPOINTMENT_STATUS)),
  vendorId: Joi.string().hex().length(24),
  userId: Joi.string().hex().length(24),
  dateFrom: Joi.date().iso(),
  dateTo: Joi.date().iso().min(Joi.ref('dateFrom')),
  sort: Joi.string().default('-date'),
});

module.exports = {
  bookAppointmentSchema,
  updateStatusSchema,
  rescheduleRequestSchema,
  appointmentQuerySchema,
};
