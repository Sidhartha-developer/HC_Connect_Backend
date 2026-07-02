const { joiStripHtml } = require('../../utils/sanitizeHtml');
const Joi = require('joi');
const { HEALTHCARE_CATEGORIES, LEAD_STATUS } = require('../../constants/enums');

const createLeadSchema = Joi.object({
  vendorId: Joi.string().hex().length(24).allow(null, '').default(null),
  category: Joi.string().valid(...Object.values(HEALTHCARE_CATEGORIES)).required(),
  requirement: Joi.string().trim().min(10).max(2000).custom(joiStripHtml).required().messages({
    'any.required': 'Requirement description is required.',
    'string.min': 'Requirement must be at least 10 characters.',
  }),
  // Guest fields
  guestName: Joi.string().trim().max(100).when('$isGuest', { is: true, then: Joi.required() }),
  guestMobile: Joi.string().pattern(/^[6-9]\d{9}$/).when('$isGuest', { is: true, then: Joi.required() }),
  guestEmail: Joi.string().email().lowercase().allow('').default(''),
});

const updateLeadStatusSchema = Joi.object({
  status: Joi.string().valid(...Object.values(LEAD_STATUS)).required(),
  note: Joi.string().allow('').max(500).default(''),
});

const leadListQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  status: Joi.string().valid(...Object.values(LEAD_STATUS)),
  category: Joi.string().valid(...Object.values(HEALTHCARE_CATEGORIES)),
  vendorId: Joi.string().hex().length(24),
  userId: Joi.string().hex().length(24),
  sort: Joi.string().default('-createdAt'),
  search: Joi.string().allow('').trim(),
});

const assignLeadSchema = Joi.object({
  vendorId: Joi.string().hex().length(24).required(),
});

module.exports = { createLeadSchema, updateLeadStatusSchema, leadListQuerySchema, assignLeadSchema };
