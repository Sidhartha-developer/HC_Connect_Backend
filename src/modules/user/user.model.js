const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { USER_STATUS, ROLES } = require('../../constants/enums');
const { SALT_ROUNDS } = require('../../constants/app');

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required.'],
      trim: true,
      maxlength: [100, 'Full name cannot exceed 100 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address.'],
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required.'],
      unique: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please provide a valid 10-digit Indian mobile number.'],
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      minlength: [8, 'Password must be at least 8 characters.'],
      select: false,
    },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.USER,
    },
    status: {
      type: String,
      enum: Object.values(USER_STATUS),
      default: USER_STATUS.UNVERIFIED,
    },
    avatar: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
    address: {
      street: { type: String, default: '' },
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      pincode: { type: String, default: '' },
    },
    isMobileVerified: { type: Boolean, default: false },
    isEmailVerified: { type: Boolean, default: false },

    // OTP fields
    otp: { type: String, select: false },
    otpExpires: { type: Date, select: false },
    otpPurpose: { type: String, select: false },

    // Password reset
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },

    // Refresh token (hashed)
    refreshToken: { type: String, select: false },

    // Notification preferences
    notificationPreferences: {
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
    },

    savedVendors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' }],

    lastLogin: { type: Date, default: null },
    loginCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.otp;
        delete ret.otpExpires;
        delete ret.otpPurpose;
        delete ret.passwordResetToken;
        delete ret.passwordResetExpires;
        delete ret.refreshToken;
        return ret;
      },
    },
  }
);

// ─── Indexes (no duplicates — unique:true already creates an index) ───
// email and mobile are indexed via unique:true in field definition
userSchema.index({ status: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ fullName: 'text', email: 'text' });

// ─── Pre-save Hook: hash password ─────────────────────────
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  this.password = await bcrypt.hash(
    this.password,
    SALT_ROUNDS
  );
});

// ─── Instance Methods ─────────────────────────────────────
userSchema.methods.comparePassword = async function (candidatePassword) {
  // FIX M-7: Guard against calling compare when password field wasn't selected
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// FIX C-3: timing-safe OTP comparison
userSchema.methods.isOTPValid = function (otp) {
  if (!this.otp || !this.otpExpires || new Date() > this.otpExpires) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(String(this.otp)), Buffer.from(String(otp)));
  } catch {
    return false; // buffers differ in length
  }
};

const User = mongoose.model('User', userSchema);
module.exports = User;
