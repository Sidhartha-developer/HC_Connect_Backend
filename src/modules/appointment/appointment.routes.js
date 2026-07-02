const express = require('express');
const router = express.Router();
const ctrl = require('./appointment.controller');
const { authenticate, authorize } = require('../../middlewares/authenticate');
const validate = require('../../middlewares/validate');
const { ROLES } = require('../../constants/enums');
const {
  bookAppointmentSchema, updateStatusSchema, rescheduleRequestSchema, appointmentQuerySchema,
} = require('./appointment.validators');

const adminRoles = [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER];

/** GET /api/appointments/slots?vendorId=&date= */
router.get('/slots', ctrl.getAvailableSlots);

/** POST /api/appointments — book */
router.post('/', authenticate, authorize(ROLES.USER), validate(bookAppointmentSchema), ctrl.bookAppointment);

/** GET /api/appointments/my */
router.get('/my', authenticate, validate(appointmentQuerySchema, 'query'), ctrl.getMyAppointments);

/** GET /api/appointments — admin */
router.get('/', authenticate, authorize(...adminRoles), validate(appointmentQuerySchema, 'query'), ctrl.getAllAppointments);

/** GET /api/appointments/:id */
router.get('/:id', authenticate, ctrl.getAppointmentById);

/** PATCH /api/appointments/:id/status */
router.patch('/:id/status', authenticate, validate(updateStatusSchema), ctrl.updateStatus);

/** PATCH /api/appointments/:id/reschedule */
router.patch('/:id/reschedule', authenticate, authorize(ROLES.USER, ROLES.VENDOR), validate(rescheduleRequestSchema), ctrl.rescheduleRequest);

module.exports = router;
