const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES } = require('../../constants/enums');
const { SALT_ROUNDS } = require('../../constants/app');

const ADMIN_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER, ROLES.SALES, ROLES.SUPPORT];

const adminUserSchema = new mongoose.Schema(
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
    },
    mobile: {
      type: String,
      trim: true,
      default: '',
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      minlength: [8, 'Password must be at least 8 characters.'],
      select: false,
    },
    role: {
      type: String,
      enum: ADMIN_ROLES,
      default: ROLES.SUPPORT,
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'blocked'],
      default: 'active',
    },
    avatar: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
    permissions: {
      vendors: { view: Boolean, edit: Boolean, approve: Boolean, delete: Boolean },
      users: { view: Boolean, edit: Boolean, delete: Boolean },
      leads: { view: Boolean, edit: Boolean, assign: Boolean },
      appointments: { view: Boolean, edit: Boolean },
      payments: { view: Boolean, refund: Boolean },
      blogs: { view: Boolean, create: Boolean, edit: Boolean, delete: Boolean },
      reports: { view: Boolean },
      settings: { view: Boolean, edit: Boolean },
    },
    otp: { type: String, select: false },
    otpExpires: { type: Date, select: false },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    refreshToken: { type: String, select: false },
    lastLogin: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser', default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.otp;
        delete ret.otpExpires;
        delete ret.passwordResetToken;
        delete ret.passwordResetExpires;
        delete ret.refreshToken;
        return ret;
      },
    },
  }
);

adminUserSchema.index({ email: 1 });
adminUserSchema.index({ role: 1 });

adminUserSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  this.password = await bcrypt.hash(
    this.password,
    SALT_ROUNDS
  );
});

adminUserSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const AdminUser = mongoose.model('AdminUser', adminUserSchema);
module.exports = AdminUser;
