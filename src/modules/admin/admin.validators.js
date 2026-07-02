const Joi = require('joi');
const { ROLES, NOTIFICATION_TYPE } = require('../../constants/enums');

const ADMIN_ROLES = [ROLES.ADMIN, ROLES.MANAGER, ROLES.SALES, ROLES.SUPPORT];

const permissionsSchema = Joi.object({
  vendors: Joi.object({
    view: Joi.boolean().default(false),
    edit: Joi.boolean().default(false),
    approve: Joi.boolean().default(false),
    delete: Joi.boolean().default(false),
  }).default({}),
  users: Joi.object({
    view: Joi.boolean().default(false),
    edit: Joi.boolean().default(false),
    delete: Joi.boolean().default(false),
  }).default({}),
  leads: Joi.object({
    view: Joi.boolean().default(false),
    edit: Joi.boolean().default(false),
    assign: Joi.boolean().default(false),
  }).default({}),
  appointments: Joi.object({
    view: Joi.boolean().default(false),
    edit: Joi.boolean().default(false),
  }).default({}),
  payments: Joi.object({
    view: Joi.boolean().default(false),
    refund: Joi.boolean().default(false),
  }).default({}),
  blogs: Joi.object({
    view: Joi.boolean().default(false),
    create: Joi.boolean().default(false),
    edit: Joi.boolean().default(false),
    delete: Joi.boolean().default(false),
  }).default({}),
  reports: Joi.object({
    view: Joi.boolean().default(false),
  }).default({}),
  settings: Joi.object({
    view: Joi.boolean().default(false),
    edit: Joi.boolean().default(false),
  }).default({}),
}).default({});

// FIX C-6: Joi schema for admin user creation with strict validation
const createAdminUserSchema = Joi.object({
  fullName: Joi.string().trim().min(2).max(100).required().messages({
    'any.required': 'Full name is required.',
  }),
  email: Joi.string().email().lowercase().trim().required().messages({
    'any.required': 'Email is required.',
  }),
  mobile: Joi.string()
    .pattern(/^[6-9]\d{9}$/)
    .allow('')
    .default('')
    .messages({ 'string.pattern.base': 'Please provide a valid 10-digit mobile number.' }),
  password: Joi.string()
    .min(8)
    .max(64)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .required()
    .messages({
      'string.pattern.base':
        'Password must have uppercase, lowercase, number, and special character.',
      'any.required': 'Password is required.',
    }),
  // Cannot create another super_admin through this route
  role: Joi.string()
    .valid(...ADMIN_ROLES)
    .required()
    .messages({ 'any.required': 'Role is required.' }),
  permissions: permissionsSchema,
});

const updateAdminUserSchema = Joi.object({
  fullName: Joi.string().trim().min(2).max(100),
  mobile: Joi.string().pattern(/^[6-9]\d{9}$/).allow(''),
  status: Joi.string().valid('active', 'inactive', 'blocked'),
  permissions: permissionsSchema,
  // role change NOT allowed via update — requires a separate privilege-escalation-safe flow
});

// FIX C-5: Broadcast notification body validation
const broadcastSchema = Joi.object({
  recipientModel: Joi.string().valid('User', 'Vendor').required().messages({
    'any.required': 'recipientModel is required.',
    'any.only': 'recipientModel must be "User" or "Vendor".',
  }),
  type: Joi.string()
    .valid(...Object.values(NOTIFICATION_TYPE))
    .required()
    .messages({ 'any.required': 'Notification type is required.' }),
  title: Joi.string().trim().min(2).max(200).required(),
  body: Joi.string().trim().min(2).max(1000).required(),
  data: Joi.object().default({}),
});

const approvePendingChangesSchema = Joi.object({
  approved: Joi.boolean().required().messages({
    'any.required': 'approved (true/false) is required.',
  }),
});

const crmRecordSchema = Joi.object({
  contact: Joi.object({
    name: Joi.string().trim().min(1).max(100).required(),
    email: Joi.string().email().lowercase().allow('').default(''),
    mobile: Joi.string().pattern(/^[6-9]\d{9}$/).allow('').default(''),
  })
    .required()
    .custom((value, helpers) => {
      if (!value.email && !value.mobile) {
        return helpers.error('any.invalid');
      }
      return value;
    })
    .messages({ 'any.invalid': 'At least one of contact email or mobile is required.' }),
  contactType: Joi.string().valid('user', 'vendor', 'prospect').default('prospect'),
  stage: Joi.string()
    .valid('new', 'contacted', 'qualified', 'proposal', 'closed_won', 'closed_lost')
    .default('new'),
  tags: Joi.array().items(Joi.string()).default([]),
  source: Joi.string().allow('').default('manual'),
  nextFollowUp: Joi.date().iso().allow(null).default(null),
});

const crmNoteSchema = Joi.object({
  note: Joi.string().trim().min(1).max(2000).required(),
});

module.exports = {
  createAdminUserSchema,
  updateAdminUserSchema,
  broadcastSchema,
  approvePendingChangesSchema,
  crmRecordSchema,
  crmNoteSchema,
};
