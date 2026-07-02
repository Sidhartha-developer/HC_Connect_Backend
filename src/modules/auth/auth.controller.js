const authService = require('./auth.service');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse } = require('../../utils/apiResponse');
const MESSAGES = require('../../constants/messages');
const { ROLES } = require('../../constants/enums');
const { REFRESH_TOKEN_COOKIE, COOKIE_MAX_AGE } = require('../../constants/app');
const config = require('../../config');

// ─── Cookie options ────────────────────────────────────────
const cookieOptions = {
  httpOnly: true,
  secure: config.env === 'production',
  sameSite: 'strict',
  maxAge: COOKIE_MAX_AGE,
};

const setRefreshCookie = (res, token) => {
  res.cookie(REFRESH_TOKEN_COOKIE, token, cookieOptions);
};

const clearRefreshCookie = (res) => {
  res.clearCookie(REFRESH_TOKEN_COOKIE, { httpOnly: true, secure: config.env === 'production' });
};

// ─── User Registration ─────────────────────────────────────
const registerUser = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  return ApiResponse.created(res, result.message, { userId: result.userId });
});

// ─── Vendor Registration ───────────────────────────────────
const registerVendor = asyncHandler(async (req, res) => {
  const result = await authService.registerVendor(req.body);
  return ApiResponse.created(res, result.message, { vendorId: result.vendorId });
});

// ─── Verify OTP ────────────────────────────────────────────
const verifyOTP = asyncHandler(async (req, res) => {
  const result = await authService.verifyOTP(req.body);
  return ApiResponse.success(res, result.message, { role: result.role });
});

// ─── Resend OTP ────────────────────────────────────────────
const resendOTP = asyncHandler(async (req, res) => {
  const result = await authService.resendOTP(req.body);
  return ApiResponse.success(res, result.message);
});

// ─── User Login ─────────────────────────────────────────────
const loginUser = asyncHandler(async (req, res) => {
  const { user, tokens } = await authService.loginUser({
    ...req.body,
    ip: req.ip || req.headers['x-forwarded-for'] || '',
    userAgent: req.headers['user-agent'] || '',
  });
  setRefreshCookie(res, tokens.refreshToken);
  return ApiResponse.success(res, MESSAGES.AUTH_LOGIN_SUCCESS, {
    user: {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      status: user.status,
      avatar: user.avatar,
      isMobileVerified: user.isMobileVerified,
    },
    accessToken: tokens.accessToken,
  });
});

// ─── Vendor Login ──────────────────────────────────────────
const loginVendor = asyncHandler(async (req, res) => {
  const { vendor, tokens } = await authService.loginVendor(req.body);
  setRefreshCookie(res, tokens.refreshToken);
  return ApiResponse.success(res, MESSAGES.AUTH_LOGIN_SUCCESS, {
    vendor: {
      _id: vendor._id,
      clinicName: vendor.clinicName,
      doctorName: vendor.doctorName,
      email: vendor.email,
      mobile: vendor.mobile,
      role: vendor.role,
      status: vendor.status,
      category: vendor.category,
      subscriptionPlan: vendor.subscriptionPlan,
      profileImage: vendor.profileImage,
    },
    accessToken: tokens.accessToken,
  });
});

// ─── Admin Login ────────────────────────────────────────────
const loginAdmin = asyncHandler(async (req, res) => {
  const { admin, tokens } = await authService.loginAdmin(req.body);
  setRefreshCookie(res, tokens.refreshToken);
  return ApiResponse.success(res, MESSAGES.AUTH_LOGIN_SUCCESS, {
    admin: {
      _id: admin._id,
      fullName: admin.fullName,
      email: admin.email,
      role: admin.role,
      status: admin.status,
      permissions: admin.permissions,
    },
    accessToken: tokens.accessToken,
  });
});

// ─── Refresh Access Token ──────────────────────────────────
const refreshTokens = asyncHandler(async (req, res) => {
  // Accept from cookie or body
  const refreshToken = req.cookies[REFRESH_TOKEN_COOKIE] || req.body.refreshToken;
  const tokens = await authService.refreshTokens(refreshToken);
  setRefreshCookie(res, tokens.refreshToken);
  return ApiResponse.success(res, MESSAGES.AUTH_REFRESH_SUCCESS, {
    accessToken: tokens.accessToken,
  });
});

// ─── Logout ─────────────────────────────────────────────────
const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.user._id, req.userRole);
  clearRefreshCookie(res);
  return ApiResponse.success(res, MESSAGES.AUTH_LOGOUT_SUCCESS);
});

// ─── Forgot Password ───────────────────────────────────────
const forgotPassword = asyncHandler(async (req, res) => {
  // role can come from query: /auth/forgot-password?role=vendor
  const role = req.query.role || ROLES.USER;
  const result = await authService.forgotPassword({ email: req.body.email, role });
  return ApiResponse.success(res, result.message);
});

// ─── Reset Password ────────────────────────────────────────
const resetPassword = asyncHandler(async (req, res) => {
  const role = req.query.role || ROLES.USER;
  const result = await authService.resetPassword({ ...req.body, role });
  return ApiResponse.success(res, result.message);
});

// ─── Change Password (authenticated) ──────────────────────
const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changePassword({
    userId: req.user._id,
    role: req.userRole,
    ...req.body,
  });
  return ApiResponse.success(res, result.message);
});

// ─── Get Current User (me) ─────────────────────────────────
const getMe = asyncHandler(async (req, res) => {
  return ApiResponse.success(res, MESSAGES.USER_FETCHED, { profile: req.user });
});

module.exports = {
  registerUser,
  registerVendor,
  verifyOTP,
  resendOTP,
  loginUser,
  loginVendor,
  loginAdmin,
  refreshTokens,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
  getMe,
};
