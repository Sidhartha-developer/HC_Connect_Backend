const express = require('express');
const router = express.Router();
const ctrl = require('./subscription.controller');
const { authenticate, authorize } = require('../../middlewares/authenticate');
const validate = require('../../middlewares/validate');
const { ROLES } = require('../../constants/enums');
const {
  createSubscriptionSchema,
  upgradeSubscriptionSchema,
  subscriptionQuerySchema,
} = require('./subscription.validators');

const adminRoles = [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER];

/** GET /api/subscriptions/plans — public pricing page */
router.get('/plans', ctrl.getPlanPricing);

/** POST /api/subscriptions — vendor subscribes */
router.post(
  '/',
  authenticate,
  authorize(ROLES.VENDOR),
  validate(createSubscriptionSchema),
  ctrl.createSubscription
);

/** GET /api/subscriptions/my */
router.get('/my', authenticate, authorize(ROLES.VENDOR), ctrl.getMySubscription);

/** GET /api/subscriptions/my/history */
router.get('/my/history', authenticate, authorize(ROLES.VENDOR), ctrl.getSubscriptionHistory);

/** DELETE /api/subscriptions/my — cancel */
router.delete('/my', authenticate, authorize(ROLES.VENDOR), ctrl.cancelSubscription);

/** GET /api/subscriptions — admin list */
router.get(
  '/',
  authenticate,
  authorize(...adminRoles),
  validate(subscriptionQuerySchema, 'query'),
  ctrl.getAllSubscriptions
);

module.exports = router;
