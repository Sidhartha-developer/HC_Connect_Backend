const Joi = require('joi');
const { SUBSCRIPTION_PLANS } = require('../../constants/enums');

const createSubscriptionSchema = Joi.object({
  plan: Joi.string().valid(...Object.values(SUBSCRIPTION_PLANS)).required(),
  billingCycle: Joi.string().valid('monthly', 'quarterly', 'yearly').default('monthly'),
  autoRenew: Joi.boolean().default(false),
  // Payment reference from payment gateway
  paymentId: Joi.string().allow('', null).default(null),
});

const upgradeSubscriptionSchema = Joi.object({
  plan: Joi.string().valid(...Object.values(SUBSCRIPTION_PLANS)).required(),
  billingCycle: Joi.string().valid('monthly', 'quarterly', 'yearly').default('monthly'),
  paymentId: Joi.string().allow('', null).default(null),
});

const subscriptionQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  status: Joi.string().valid('active', 'expired', 'cancelled', 'trial'),
  plan: Joi.string().valid(...Object.values(SUBSCRIPTION_PLANS)),
  sort: Joi.string().default('-createdAt'),
});

module.exports = { createSubscriptionSchema, upgradeSubscriptionSchema, subscriptionQuerySchema };
