const Joi = require('joi');

const updateProfileSchema = Joi.object({
  fullName: Joi.string().trim().min(2).max(100),
  address: Joi.object({
    street: Joi.string().allow('').default(''),
    city: Joi.string().allow('').default(''),
    state: Joi.string().allow('').default(''),
    pincode: Joi.string().allow('').default(''),
  }),
  notificationPreferences: Joi.object({
    email: Joi.boolean(),
    sms: Joi.boolean(),
    push: Joi.boolean(),
  }),
});

const userListQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  search: Joi.string().allow('').trim(),
  status: Joi.string().valid('active', 'inactive', 'blocked', 'unverified'),
  sort: Joi.string().default('-createdAt'),
});

const savedVendorSchema = Joi.object({
  vendorId: Joi.string().hex().length(24).required().messages({
    'any.required': 'Vendor ID is required.',
    'string.hex': 'Invalid vendor ID.',
    'string.length': 'Invalid vendor ID.',
  }),
});

module.exports = { updateProfileSchema, userListQuerySchema, savedVendorSchema };
