const authRepo = require('./auth.repository');
const { generateTokenPair, verifyRefreshToken } = require('../../utils/jwtHelper');
const { generateOTP, getOTPExpiry } = require('../../utils/otpHelper');
const { generateToken, hashToken } = require('../../utils/helpers');
const {
  sendOTPEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendVendorApprovalEmail,
} = require('../../utils/emailService');
const AppError = require('../../utils/AppError');
const MESSAGES = require('../../constants/messages');
const { ROLES, USER_STATUS, VENDOR_STATUS, OTP_PURPOSE } = require('../../constants/enums');
const config = require('../../config');
const logger = require('../../utils/logger');

class AuthService {
  // ─────────────────────────────────────────────────────────
  // USER REGISTRATION
  // ─────────────────────────────────────────────────────────
  async registerUser({ fullName, email, mobile, password }) {
    // 1. Check duplicates
    const existing = await authRepo.findUserByEmailOrMobile(email, mobile);
    if (existing) {
      throw AppError.conflict(MESSAGES.USER_ALREADY_EXISTS);
    }

    // 2. Generate OTP
    const otp = generateOTP();
    const otpExpires = getOTPExpiry(config.otp.expiresMinutes);

    // 3. Create user (unverified)
    const user = await authRepo.createUser({
      fullName,
      email,
      mobile,
      password,
      status: USER_STATUS.UNVERIFIED,
      otp,
      otpExpires,
      otpPurpose: OTP_PURPOSE.REGISTRATION,
    });

    // 4. Send OTP (async – fire and forget)
    sendOTPEmail(email, otp, 'mobile verification').catch((err) =>
      logger.error(`OTP email failed: ${err.message}`)
    );

    return {
      userId: user._id,
      message: MESSAGES.AUTH_REGISTER_SUCCESS,
    };
  }

  // ─────────────────────────────────────────────────────────
  // VENDOR REGISTRATION
  // ─────────────────────────────────────────────────────────
  async registerVendor({ clinicName, doctorName, email, mobile, password, category, experience, address }) {
    const existing = await authRepo.findVendorByEmailOrMobile(email, mobile);
    if (existing) {
      throw AppError.conflict(MESSAGES.VENDOR_ALREADY_EXISTS);
    }

    const otp = generateOTP();
    const otpExpires = getOTPExpiry(config.otp.expiresMinutes);

    const vendor = await authRepo.createVendor({
      clinicName,
      doctorName,
      email,
      mobile,
      password,
      category,
      experience: experience || 0,
      address: address || {},
      status: VENDOR_STATUS.PENDING,
      otp,
      otpExpires,
      otpPurpose: OTP_PURPOSE.REGISTRATION,
    });

    sendOTPEmail(email, otp, 'mobile verification').catch((err) =>
      logger.error(`Vendor OTP email failed: ${err.message}`)
    );

    return {
      vendorId: vendor._id,
      message: MESSAGES.VENDOR_REGISTERED,
    };
  }

  // ─────────────────────────────────────────────────────────
  // VERIFY OTP (User & Vendor share the same flow)
  // ─────────────────────────────────────────────────────────
  async verifyOTP({ mobile, otp, purpose }) {
    // Try user first, then vendor
    let entity = await authRepo.findUserByMobile(mobile);
    let entityType = ROLES.USER;

    if (!entity) {
      entity = await authRepo.findVendorByMobile(mobile);
      entityType = ROLES.VENDOR;
    }

    if (!entity) {
      throw AppError.notFound(MESSAGES.USER_NOT_FOUND);
    }

    if (!entity.isOTPValid(otp)) {
      throw AppError.badRequest(MESSAGES.AUTH_OTP_INVALID);
    }

    if (entity.otpPurpose !== purpose) {
      throw AppError.badRequest(`OTP is not valid for this purpose.`);
    }

    // Mark verified
    const update = {
      otp: null,
      otpExpires: null,
      otpPurpose: null,
      isMobileVerified: true,
    };

    if (entityType === ROLES.USER) {
      update.status = USER_STATUS.ACTIVE;
      await authRepo.updateUser(entity._id, update);
      sendWelcomeEmail(entity.email, entity.fullName).catch(() => {});
    } else {
      // Vendor stays PENDING for admin approval, but mobile is verified
      await authRepo.updateVendor(entity._id, update);
    }

    return { message: MESSAGES.AUTH_OTP_VERIFIED, role: entityType };
  }

  // ─────────────────────────────────────────────────────────
  // RESEND OTP
  // ─────────────────────────────────────────────────────────
  async resendOTP({ mobile, purpose }) {
    let entity = await authRepo.findUserByMobile(mobile);
    let isVendor = false;

    if (!entity) {
      entity = await authRepo.findVendorByMobile(mobile);
      isVendor = true;
    }

    if (!entity) throw AppError.notFound(MESSAGES.USER_NOT_FOUND);

    const otp = generateOTP();
    const otpExpires = getOTPExpiry(config.otp.expiresMinutes);

    const update = { otp, otpExpires, otpPurpose: purpose };

    if (isVendor) {
      await authRepo.updateVendor(entity._id, update);
    } else {
      await authRepo.updateUser(entity._id, update);
    }

    sendOTPEmail(entity.email, otp, purpose).catch(() => {});

    return { message: MESSAGES.AUTH_OTP_SENT };
  }

  // ─────────────────────────────────────────────────────────
  // USER LOGIN
  // ─────────────────────────────────────────────────────────
  async loginUser({ email, password, ip, userAgent }) {
    const user = await authRepo.findUserByEmail(email);
    if (!user) {
      // FIX M-1 LoginLog: record failed attempt even when user not found
      // Don't log actor since we don't know who it is — log IP only
      const logger = require('../../utils/logger');
      logger.warn(`Failed login attempt for email=${email} ip=${ip}`);
      throw AppError.unauthorized(MESSAGES.AUTH_INVALID_CREDENTIALS);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      const LoginLog = require('../loginLog/loginLog.model');
      LoginLog.create({ actor: user._id, actorModel: 'User', email, ip: ip||'', userAgent: userAgent||'', success: false, failureReason: 'Invalid password' }).catch(() => {});
      throw AppError.unauthorized(MESSAGES.AUTH_INVALID_CREDENTIALS);
    }

    if (user.status === USER_STATUS.BLOCKED) {
      throw AppError.unauthorized(MESSAGES.AUTH_ACCOUNT_BLOCKED);
    }

    if (user.status === USER_STATUS.UNVERIFIED) {
      throw AppError.unauthorized(MESSAGES.AUTH_ACCOUNT_UNVERIFIED);
    }

    const tokens = generateTokenPair({ _id: user._id, role: user.role });

    await authRepo.updateUser(user._id, {
      refreshToken: hashToken(tokens.refreshToken),
      lastLogin: new Date(),
      $inc: { loginCount: 1 },
    });

    // Record successful login
    const LoginLog = require('../loginLog/loginLog.model');
    LoginLog.create({ actor: user._id, actorModel: 'User', email, ip: ip||'', userAgent: userAgent||'', success: true }).catch(() => {});

    return { user, tokens };
  }

  // ─────────────────────────────────────────────────────────
  // VENDOR LOGIN
  // ─────────────────────────────────────────────────────────
  async loginVendor({ email, password }) {
    const vendor = await authRepo.findVendorByEmail(email);
    if (!vendor) throw AppError.unauthorized(MESSAGES.AUTH_INVALID_CREDENTIALS);

    const isMatch = await vendor.comparePassword(password);
    if (!isMatch) throw AppError.unauthorized(MESSAGES.AUTH_INVALID_CREDENTIALS);

    if (vendor.status === VENDOR_STATUS.BLOCKED) {
      throw AppError.unauthorized(MESSAGES.AUTH_ACCOUNT_BLOCKED);
    }

    if (!vendor.isMobileVerified) {
      throw AppError.unauthorized(MESSAGES.AUTH_ACCOUNT_UNVERIFIED);
    }

    const tokens = generateTokenPair({ _id: vendor._id, role: ROLES.VENDOR });

    await authRepo.updateVendor(vendor._id, {
      refreshToken: hashToken(tokens.refreshToken),
      lastLogin: new Date(),
    });

    return { vendor, tokens };
  }

  // ─────────────────────────────────────────────────────────
  // ADMIN LOGIN
  // ─────────────────────────────────────────────────────────
  async loginAdmin({ email, password }) {
    const admin = await authRepo.findAdminByEmail(email);
    if (!admin) throw AppError.unauthorized(MESSAGES.AUTH_INVALID_CREDENTIALS);

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) throw AppError.unauthorized(MESSAGES.AUTH_INVALID_CREDENTIALS);

    if (admin.status !== 'active') {
      throw AppError.unauthorized(MESSAGES.AUTH_ACCOUNT_BLOCKED);
    }

    const tokens = generateTokenPair({ _id: admin._id, role: admin.role });

    await authRepo.updateAdminUser(admin._id, {
      refreshToken: hashToken(tokens.refreshToken),
      lastLogin: new Date(),
    });

    return { admin, tokens };
  }

  // ─────────────────────────────────────────────────────────
  // REFRESH ACCESS TOKEN
  // ─────────────────────────────────────────────────────────
  async refreshTokens(refreshToken) {
    if (!refreshToken) throw AppError.unauthorized(MESSAGES.AUTH_TOKEN_MISSING);

    const decoded = verifyRefreshToken(refreshToken);
    const hashedToken = hashToken(refreshToken);
    const { id, role } = decoded;

    // FIX H-1: Single query that fetches entity AND refreshToken in one round-trip
    let entity;
    if (role === ROLES.USER) {
      entity = await require('../user/user.model').findById(id).select('+refreshToken');
    } else if (role === ROLES.VENDOR) {
      entity = await require('../vendor/vendor.model').findById(id).select('+refreshToken');
    } else {
      entity = await require('../admin/adminUser.model').findById(id).select('+refreshToken');
    }

    if (!entity) throw AppError.unauthorized(MESSAGES.AUTH_TOKEN_INVALID);

    if (!entity.refreshToken || entity.refreshToken !== hashedToken) {
      throw AppError.unauthorized(MESSAGES.AUTH_TOKEN_INVALID);
    }

    if (entity.status === 'blocked') {
      throw AppError.unauthorized(MESSAGES.AUTH_ACCOUNT_BLOCKED);
    }

    const tokens = generateTokenPair({ _id: entity._id, role });

    // Rotate refresh token
    const update = { refreshToken: hashToken(tokens.refreshToken) };
    if (role === ROLES.USER) await authRepo.updateUser(id, update);
    else if (role === ROLES.VENDOR) await authRepo.updateVendor(id, update);
    else await authRepo.updateAdminUser(id, update);

    return tokens;
  }

  // ─────────────────────────────────────────────────────────
  // LOGOUT
  // ─────────────────────────────────────────────────────────
  async logout(userId, role) {
    const update = { refreshToken: null };
    if (role === ROLES.USER) await authRepo.updateUser(userId, update);
    else if (role === ROLES.VENDOR) await authRepo.updateVendor(userId, update);
    else await authRepo.updateAdminUser(userId, update);
  }

  // ─────────────────────────────────────────────────────────
  // FORGOT PASSWORD
  // ─────────────────────────────────────────────────────────
  async forgotPassword({ email, role = ROLES.USER }) {
    let entity;
    let updateFn;

    if (role === ROLES.VENDOR) {
      entity = await authRepo.findVendorByEmail(email);
      updateFn = (id, data) => authRepo.updateVendor(id, data);
    } else if ([ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.SALES, ROLES.SUPPORT].includes(role)) {
      entity = await authRepo.findAdminByEmail(email);
      updateFn = (id, data) => authRepo.updateAdminUser(id, data);
    } else {
      entity = await authRepo.findUserByEmail(email);
      updateFn = (id, data) => authRepo.updateUser(id, data);
    }

    // Always respond 200 to prevent email enumeration
    if (!entity) return { message: MESSAGES.AUTH_PASSWORD_RESET_LINK };

    const resetToken = generateToken(32);
    const hashedResetToken = hashToken(resetToken);
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await updateFn(entity._id, {
      passwordResetToken: hashedResetToken,
      passwordResetExpires: expires,
    });

    const baseUrl = Array.isArray(config.clientUrls) ? config.clientUrls[0] : config.clientUrls;
    const resetLink = `${baseUrl}/reset-password?token=${resetToken}&role=${role}`;
    sendPasswordResetEmail(email, resetLink).catch(() => {});

    return { message: MESSAGES.AUTH_PASSWORD_RESET_LINK };
  }

  // ─────────────────────────────────────────────────────────
  // RESET PASSWORD
  // ─────────────────────────────────────────────────────────
  async resetPassword({ token, password, role = ROLES.USER }) {
    const hashedToken = hashToken(token);
    const entity = await authRepo.findByResetToken(hashedToken, role);

    if (!entity) {
      throw AppError.badRequest('Password reset token is invalid or has expired.');
    }

    entity.password = password;
    entity.passwordResetToken = undefined;
    entity.passwordResetExpires = undefined;
    entity.refreshToken = undefined; // Invalidate all sessions
    await entity.save();

    return { message: MESSAGES.AUTH_PASSWORD_RESET_SUCCESS };
  }

  // ─────────────────────────────────────────────────────────
  // CHANGE PASSWORD (authenticated)
  // ─────────────────────────────────────────────────────────
  async changePassword({ userId, role, currentPassword, newPassword }) {
    let entity;

    if (role === ROLES.USER) {
      entity = await require('../user/user.model').findById(userId).select('+password');
    } else if (role === ROLES.VENDOR) {
      entity = await require('../vendor/vendor.model').findById(userId).select('+password');
    } else {
      entity = await require('../admin/adminUser.model').findById(userId).select('+password');
    }

    if (!entity) throw AppError.notFound(MESSAGES.USER_NOT_FOUND);

    const isMatch = await entity.comparePassword(currentPassword);
    if (!isMatch) throw AppError.badRequest('Current password is incorrect.');

    // FIX H-6: Prevent reusing the same password
    const isSame = await entity.comparePassword(newPassword);
    if (isSame) throw AppError.badRequest('New password must be different from your current password.');

    entity.password = newPassword;
    entity.refreshToken = undefined; // Force re-login on all devices
    await entity.save();

    return { message: MESSAGES.AUTH_PASSWORD_CHANGED };
  }
}

module.exports = new AuthService();
