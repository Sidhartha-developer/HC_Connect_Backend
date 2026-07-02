const express = require('express');
const router = express.Router();
const ctrl = require('./lead.controller');
const { authenticate, authorize, optionalAuthenticate } = require('../../middlewares/authenticate');
const validate = require('../../middlewares/validate');
const { ROLES } = require('../../constants/enums');
const { createLeadSchema, updateLeadStatusSchema, leadListQuerySchema, assignLeadSchema } = require('./lead.validators');

const adminRoles = [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.SALES];
const setGuestValidationContext = (req, _res, next) => {
  req.validationContext = { isGuest: !req.user };
  next();
};

/**
 * @route  POST /api/leads
 * @desc   Submit an enquiry (guest or logged-in user)
 * @access Public (optional auth)
 */
router.post('/', optionalAuthenticate, setGuestValidationContext, validate(createLeadSchema), ctrl.createLead);

/**
 * @route  GET /api/leads/my
 * @desc   Get my leads (user or vendor)
 * @access Private
 */
router.get('/my', authenticate, validate(leadListQuerySchema, 'query'), ctrl.getMyLeads);

/**
 * @route  GET /api/leads
 * @desc   Get all leads (admin)
 * @access Private (admin)
 */
router.get('/', authenticate, authorize(...adminRoles), validate(leadListQuerySchema, 'query'), ctrl.getAllLeads);

/**
 * @route  GET /api/leads/:id
 * @desc   Get single lead
 * @access Private
 */
router.get('/:id', authenticate, ctrl.getLeadById);

/**
 * @route  PATCH /api/leads/:id/status
 * @desc   Update lead status (vendor or admin)
 * @access Private (vendor, admin)
 */
router.patch(
  '/:id/status',
  authenticate,
  authorize(ROLES.VENDOR, ...adminRoles),
  validate(updateLeadStatusSchema),
  ctrl.updateLeadStatus
);

/**
 * @route  PATCH /api/leads/:id/assign
 * @desc   Assign lead to a vendor (admin)
 * @access Private (admin)
 */
router.patch(
  '/:id/assign',
  authenticate,
  authorize(...adminRoles),
  validate(assignLeadSchema),
  ctrl.assignLead
);

module.exports = router;
