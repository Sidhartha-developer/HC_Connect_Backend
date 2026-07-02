const express = require('express');
const router = express.Router();
const ctrl = require('./payment.controller');
const { authenticate, authorize } = require('../../middlewares/authenticate');
const validate = require('../../middlewares/validate');
const { ROLES } = require('../../constants/enums');
const { initiatePaymentSchema, verifyPaymentSchema, refundSchema, paymentQuerySchema } = require('./payment.validators');

const adminRoles = [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER];

/** POST /api/payments/initiate */
router.post('/initiate', authenticate, authorize(ROLES.USER, ROLES.VENDOR), validate(initiatePaymentSchema), ctrl.initiatePayment);

/** POST /api/payments/verify */
router.post('/verify', authenticate, validate(verifyPaymentSchema), ctrl.verifyPayment);

/** GET /api/payments/my */
router.get('/my', authenticate, validate(paymentQuerySchema, 'query'), ctrl.getMyPayments);

/** GET /api/payments/revenue — admin stats */
router.get('/revenue', authenticate, authorize(...adminRoles), ctrl.getRevenueStats);

/** POST /api/payments/refund — admin */
router.post('/refund', authenticate, authorize(...adminRoles), validate(refundSchema), ctrl.processRefund);

/** GET /api/payments — admin list */
router.get('/', authenticate, authorize(...adminRoles), validate(paymentQuerySchema, 'query'), ctrl.getAllPayments);

/** GET /api/payments/:id */
router.get('/:id', authenticate, ctrl.getPaymentById);

module.exports = router;
