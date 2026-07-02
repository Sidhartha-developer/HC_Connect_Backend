const express = require('express');
const router = express.Router();

const ctrl = require('./auth.controller');
const validate = require('../../middlewares/validate');
const { authenticate } = require('../../middlewares/authenticate');
const { authLimiter, otpLimiter } = require('../../middlewares/rateLimiter');
const {
  userRegisterSchema,
  vendorRegisterSchema,
  loginSchema,
  verifyOTPSchema,
  resendOTPSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} = require('./auth.validators');

// ─── User Auth ─────────────────────────────────────────────
/**
 * @route  POST /api/auth/user/register
 * @desc   Register a new user
 * @access Public
 */
router.post('/user/register', authLimiter, validate(userRegisterSchema), ctrl.registerUser);

/**
 * @route  POST /api/auth/user/login
 * @desc   Login user
 * @access Public
 */
router.post('/user/login', authLimiter, validate(loginSchema), ctrl.loginUser);

// ─── Vendor Auth ───────────────────────────────────────────
/**
 * @route  POST /api/auth/vendor/register
 * @desc   Register a new vendor
 * @access Public
 */
router.post('/vendor/register', authLimiter, validate(vendorRegisterSchema), ctrl.registerVendor);

/**
 * @route  POST /api/auth/vendor/login
 * @desc   Login vendor
 * @access Public
 */
router.post('/vendor/login', authLimiter, validate(loginSchema), ctrl.loginVendor);

// ─── Admin Auth ────────────────────────────────────────────
/**
 * @route  POST /api/auth/admin/login
 * @desc   Login admin
 * @access Public
 */
router.post('/admin/login', authLimiter, validate(loginSchema), ctrl.loginAdmin);

// ─── OTP ───────────────────────────────────────────────────
/**
 * @route  POST /api/auth/otp/verify
 * @desc   Verify OTP (user & vendor)
 * @access Public
 */
router.post('/otp/verify', otpLimiter, validate(verifyOTPSchema), ctrl.verifyOTP);

/**
 * @route  POST /api/auth/otp/resend
 * @desc   Resend OTP
 * @access Public
 */
router.post('/otp/resend', otpLimiter, validate(resendOTPSchema), ctrl.resendOTP);

// ─── Token ─────────────────────────────────────────────────
/**
 * @route  POST /api/auth/refresh
 * @desc   Refresh access token  (FIX H-7: rate limited)
 * @access Public
 */
router.post('/refresh', authLimiter, ctrl.refreshTokens);

// ─── Password ──────────────────────────────────────────────
/**
 * @route  POST /api/auth/forgot-password
 * @desc   Send password reset email  (?role=user|vendor|admin)
 * @access Public
 */
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), ctrl.forgotPassword);

/**
 * @route  POST /api/auth/reset-password
 * @desc   Reset password with token  (?role=user|vendor|admin)
 * @access Public
 */
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), ctrl.resetPassword);

/**
 * @route  POST /api/auth/change-password
 * @desc   Change password (authenticated)
 * @access Private
 */
router.post(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  ctrl.changePassword
);

// ─── Session ───────────────────────────────────────────────
/**
 * @route  GET /api/auth/me
 * @desc   Get current authenticated profile
 * @access Private
 */
router.get('/me', authenticate, ctrl.getMe);

/**
 * @route  POST /api/auth/logout
 * @desc   Logout (clear refresh token)
 * @access Private
 */
router.post('/logout', authenticate, ctrl.logout);

module.exports = router;
