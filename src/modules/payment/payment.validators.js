const Joi = require('joi');
const { PAYMENT_TYPE, PAYMENT_STATUS } = require('../../constants/enums');

const initiatePaymentSchema = Joi.object({
  type: Joi.string().valid(...Object.values(PAYMENT_TYPE)).required(),
  amount: Joi.number().min(1).required(),
  currency: Joi.string().default('INR'),
  subscriptionId: Joi.string().hex().length(24).allow(null, '').default(null),
  appointmentId: Joi.string().hex().length(24).allow(null, '').default(null),
  description: Joi.string().allow('').max(500).default(''),
  gateway: Joi.string().valid('razorpay', 'stripe', 'manual', 'offline').default('razorpay'),
});

const verifyPaymentSchema = Joi.object({
  paymentId: Joi.string().hex().length(24).required(),
  gatewayOrderId: Joi.string().required(),
  gatewayPaymentId: Joi.string().required(),
  gatewaySignature: Joi.string().required(),
});

const refundSchema = Joi.object({
  paymentId: Joi.string().hex().length(24).required(),
  amount: Joi.number().min(1).required(),
  reason: Joi.string().trim().min(5).max(500).required(),
});

const paymentQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  status: Joi.string().valid(...Object.values(PAYMENT_STATUS)),
  type: Joi.string().valid(...Object.values(PAYMENT_TYPE)),
  dateFrom: Joi.date().iso(),
  dateTo: Joi.date().iso(),
  sort: Joi.string().default('-createdAt'),
});

module.exports = { initiatePaymentSchema, verifyPaymentSchema, refundSchema, paymentQuerySchema };
