const Joi = require('joi');
const { ROLES } = require('../../constants/enums');

const passwordSchema = Joi.string()
  .min(8)
  .max(64)
  .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
  .messages({
    'string.pattern.base':
      'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.',
    'string.min': 'Password must be at least 8 characters.',
    'string.max': 'Password cannot exceed 64 characters.',
  });

const mobileSchema = Joi.string()
  .pattern(/^[6-9]\d{9}$/)
  .messages({ 'string.pattern.base': 'Please provide a valid 10-digit Indian mobile number.' });

// ─── User Registration ────────────────────────────────────
const userRegisterSchema = Joi.object({
  fullName: Joi.string().trim().min(2).max(100).required().messages({
    'string.min': 'Full name must be at least 2 characters.',
    'any.required': 'Full name is required.',
  }),
  email: Joi.string().email().lowercase().trim().required().messages({
    'string.email': 'Please provide a valid email address.',
    'any.required': 'Email is required.',
  }),
  mobile: mobileSchema.required().messages({ 'any.required': 'Mobile number is required.' }),
  password: passwordSchema.required().messages({ 'any.required': 'Password is required.' }),
});

// ─── Vendor Registration ──────────────────────────────────
const vendorRegisterSchema = Joi.object({
  clinicName: Joi.string().trim().min(2).max(200).required().messages({
    'any.required': 'Clinic/Business name is required.',
  }),
  doctorName: Joi.string().trim().min(2).max(100).required().messages({
    'any.required': 'Doctor/Practitioner name is required.',
  }),
  email: Joi.string().email().lowercase().trim().required(),
  mobile: mobileSchema.required(),
  password: passwordSchema.required(),
  category: Joi.string()
    .valid(
      'Allopathy',
      'Homeopathy',
      'Ayurveda',
      'Skin, Hair & Aesthetic Treatments',
      'Nutrition & Wellness'
    )
    .required()
    .messages({ 'any.required': 'Healthcare category is required.' }),
  experience: Joi.number().min(0).max(60).default(0),
  address: Joi.object({
    street: Joi.string().allow('').default(''),
    city: Joi.string().allow('').default(''),
    state: Joi.string().allow('').default(''),
    pincode: Joi.string().allow('').default(''),
  }).default({}),
});

// ─── Login (works for user, vendor, admin) ───────────────
const loginSchema = Joi.object({
  email: Joi.string().email().lowercase().trim().required().messages({
    'any.required': 'Email is required.',
  }),
  password: Joi.string().required().messages({
    'any.required': 'Password is required.',
  }),
});

// ─── OTP Verification ─────────────────────────────────────
const verifyOTPSchema = Joi.object({
  mobile: mobileSchema.required(),
  otp: Joi.string().length(6).pattern(/^\d+$/).required().messages({
    'string.length': 'OTP must be exactly 6 digits.',
    'string.pattern.base': 'OTP must contain only numbers.',
    'any.required': 'OTP is required.',
  }),
  purpose: Joi.string()
    .valid('registration', 'login', 'forgot_password', 'mobile_verify')
    .default('registration'),
});

// ─── Resend OTP ────────────────────────────────────────────
const resendOTPSchema = Joi.object({
  mobile: mobileSchema.required(),
  purpose: Joi.string()
    .valid('registration', 'login', 'forgot_password', 'mobile_verify')
    .default('registration'),
});

// ─── Forgot Password ──────────────────────────────────────
const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().lowercase().trim().required(),
});

// ─── Reset Password ───────────────────────────────────────
const resetPasswordSchema = Joi.object({
  token: Joi.string().required(),
  password: passwordSchema.required(),
  confirmPassword: Joi.string().valid(Joi.ref('password')).required().messages({
    'any.only': 'Passwords do not match.',
    'any.required': 'Confirm password is required.',
  }),
});

// ─── Change Password ──────────────────────────────────────
const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required().messages({
    'any.required': 'Current password is required.',
  }),
  newPassword: passwordSchema.required(),
  confirmPassword: Joi.string().valid(Joi.ref('newPassword')).required().messages({
    'any.only': 'Passwords do not match.',
  }),
});

// ─── Refresh Token ────────────────────────────────────────
const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().optional(), // also accepted from cookie
});

module.exports = {
  userRegisterSchema,
  vendorRegisterSchema,
  loginSchema,
  verifyOTPSchema,
  resendOTPSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  refreshTokenSchema,
};
