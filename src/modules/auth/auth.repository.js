const User = require('../user/user.model');
const Vendor = require('../vendor/vendor.model');
const AdminUser = require('../admin/adminUser.model');
const { ROLES } = require('../../constants/enums');

// ─── Resolve model by role ─────────────────────────────────
const resolveModel = (role) => {
  if (role === ROLES.VENDOR) return Vendor;
  if ([ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.SALES, ROLES.SUPPORT].includes(role))
    return AdminUser;
  return User;
};

class AuthRepository {
  // ── User ────────────────────────────────────────────────
  async findUserByEmail(email) {
    return User.findOne({ email: email.toLowerCase().trim() }).select(
      '+password +otp +otpExpires +otpPurpose +passwordResetToken +passwordResetExpires +refreshToken'
    );
  }

  async findUserByMobile(mobile) {
    return User.findOne({ mobile }).select(
      '+password +otp +otpExpires +otpPurpose +passwordResetToken +passwordResetExpires +refreshToken'
    );
  }

  async findUserByEmailOrMobile(email, mobile) {
    return User.findOne({ $or: [{ email: email.toLowerCase().trim() }, { mobile }] });
  }

  async createUser(data) {
    const user = new User(data);
    return user.save();
  }

  async updateUser(id, update) {
    return User.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  }

  async findUserById(id) {
    return User.findById(id);
  }

  // ── Vendor ──────────────────────────────────────────────
  async findVendorByEmail(email) {
    return Vendor.findOne({ email: email.toLowerCase().trim() }).select(
      '+password +otp +otpExpires +otpPurpose +passwordResetToken +passwordResetExpires +refreshToken'
    );
  }

  async findVendorByMobile(mobile) {
    return Vendor.findOne({ mobile }).select(
      '+password +otp +otpExpires +otpPurpose +passwordResetToken +passwordResetExpires +refreshToken'
    );
  }

  async findVendorByEmailOrMobile(email, mobile) {
    return Vendor.findOne({ $or: [{ email: email.toLowerCase().trim() }, { mobile }] });
  }

  async createVendor(data) {
    const vendor = new Vendor(data);
    return vendor.save();
  }

  async updateVendor(id, update) {
    return Vendor.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  }

  async findVendorById(id) {
    return Vendor.findById(id);
  }

  // ── Admin ───────────────────────────────────────────────
  async findAdminByEmail(email) {
    return AdminUser.findOne({ email: email.toLowerCase().trim() }).select(
      '+password +otp +otpExpires +passwordResetToken +passwordResetExpires +refreshToken'
    );
  }

  async createAdminUser(data) {
    const admin = new AdminUser(data);
    return admin.save();
  }

  async updateAdminUser(id, update) {
    return AdminUser.findByIdAndUpdate(id, update, { new: true, runValidators: true, context: 'query' });
  }

  async findAdminById(id) {
    return AdminUser.findById(id);
  }

  // ── Generic by role ─────────────────────────────────────
  async findByResetToken(hashedToken, role = ROLES.USER) {
    const Model = resolveModel(role);
    return Model.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    }).select('+password +passwordResetToken +passwordResetExpires');
  }
}

module.exports = new AuthRepository();
