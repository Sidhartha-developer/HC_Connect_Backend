const { joiStripHtml } = require('../../utils/sanitizeHtml');
const Joi = require('joi');

const createReviewSchema = Joi.object({
  vendorId: Joi.string().hex().length(24).required(),
  appointmentId: Joi.string().hex().length(24).allow(null, '').default(null),
  rating: Joi.number().integer().min(1).max(5).required().messages({ 'any.required': 'Rating is required.' }),
  title: Joi.string().trim().max(100).allow('').default(''),
  comment: Joi.string().trim().max(2000).allow('').custom(joiStripHtml).default(''),
});

const vendorReplySchema = Joi.object({
  text: Joi.string().trim().min(1).max(1000).required(),
});

const reviewQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  vendorId: Joi.string().hex().length(24),
  userId: Joi.string().hex().length(24),
  minRating: Joi.number().min(1).max(5),
  sort: Joi.string().default('-createdAt'),
});

module.exports = { createReviewSchema, vendorReplySchema, reviewQuerySchema };
