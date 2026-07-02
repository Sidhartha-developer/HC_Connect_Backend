const { joiStripHtml } = require('../../utils/sanitizeHtml');
const Joi = require('joi');
const { HEALTHCARE_CATEGORIES, VENDOR_STATUS } = require('../../constants/enums');

const serviceItemSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  description: Joi.string().allow('').max(500).default(''),
  price: Joi.number().min(0).default(0),
  duration: Joi.number().min(5).max(480).default(30),
  isActive: Joi.boolean().default(true),
});

const workingHourSchema = Joi.object({
  day: Joi.string()
    .valid('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')
    .required(),
  isOpen: Joi.boolean().default(true),
  openTime: Joi.string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .default('09:00'),
  closeTime: Joi.string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .default('18:00'),
  slots: Joi.array().items(Joi.string()).default([]),
});

const updateVendorProfileSchema = Joi.object({
  clinicName: Joi.string().trim().min(2).max(200),
  doctorName: Joi.string().trim().min(2).max(100),
  description: Joi.string().allow('').max(2000).custom(joiStripHtml),
  experience: Joi.number().min(0).max(60),
  qualifications: Joi.array().items(Joi.string()).max(20),
  registrationNumber: Joi.string().allow('').max(50),
  consultationFee: Joi.number().min(0),
  services: Joi.array().items(serviceItemSchema).max(50),
  workingHours: Joi.array().items(workingHourSchema).max(7),
  address: Joi.object({
    street: Joi.string().allow('').default(''),
    city: Joi.string().allow('').default(''),
    state: Joi.string().allow('').default(''),
    pincode: Joi.string().allow('').default(''),
    country: Joi.string().default('India'),
  }),
  website: Joi.string().uri().allow('').max(200),
  notificationPreferences: Joi.object({
    email: Joi.boolean(),
    sms: Joi.boolean(),
    push: Joi.boolean(),
  }),
});

const vendorListQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  search: Joi.string().allow('').trim(),
  status: Joi.string().valid(...Object.values(VENDOR_STATUS)),
  category: Joi.string().valid(...Object.values(HEALTHCARE_CATEGORIES)),
  city: Joi.string().allow('').trim(),
  minExp: Joi.number().min(0),
  maxExp: Joi.number().max(60),
  minRating: Joi.number().min(1).max(5),
  isFeatured: Joi.boolean(),
  sort: Joi.string().default('-createdAt'),
});

const publicVendorQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  search: Joi.string().allow('').trim(),
  category: Joi.string().valid(...Object.values(HEALTHCARE_CATEGORIES)),
  city: Joi.string().allow('').trim(),
  minExp: Joi.number().min(0),
  maxExp: Joi.number().max(60),
  minRating: Joi.number().min(1).max(5),
  sort: Joi.string().default('-averageRating'),
  lat: Joi.number().min(-90).max(90),
  lng: Joi.number().min(-180).max(180),
  radius: Joi.number().min(1).max(100).default(10),
});

const galleryUploadSchema = Joi.object({
  caption: Joi.string().allow('').max(200).default(''),
});

const approveVendorSchema = Joi.object({
  approved: Joi.boolean().required(),
  rejectionReason: Joi.string().when('approved', {
    is: false,
    then: Joi.string().min(5).max(500).required().messages({
      'any.required': 'Rejection reason is required when rejecting a vendor.',
    }),
    otherwise: Joi.string().allow('').optional(),
  }),
  adminNotes: Joi.string().allow('').max(1000),
});

module.exports = {
  updateVendorProfileSchema,
  vendorListQuerySchema,
  publicVendorQuerySchema,
  galleryUploadSchema,
  approveVendorSchema,
};
