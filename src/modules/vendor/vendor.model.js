const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { VENDOR_STATUS, ROLES, HEALTHCARE_CATEGORIES, SUBSCRIPTION_PLANS } = require('../../constants/enums');
const { SALT_ROUNDS } = require('../../constants/app');

const workingHoursSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      required: true,
    },
    isOpen: { type: Boolean, default: true },
    openTime: { type: String, default: '09:00' },
    closeTime: { type: String, default: '18:00' },
    slots: [{ type: String }],
  },
  { _id: false }
);

const galleryItemSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    caption: { type: String, default: '' },
  },
  { _id: true, timestamps: true }
);

const vendorSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email.'],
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
    role: { type: String, default: ROLES.VENDOR, immutable: true },
    clinicName: {
      type: String,
      required: [true, 'Clinic/Business name is required.'],
      trim: true,
      maxlength: [200, 'Clinic name cannot exceed 200 characters.'],
    },
    doctorName: {
      type: String,
      required: [true, 'Doctor/Practitioner name is required.'],
      trim: true,
      maxlength: [100, 'Doctor name cannot exceed 100 characters.'],
    },
    category: {
      type: String,
      required: [true, 'Category is required.'],
      enum: Object.values(HEALTHCARE_CATEGORIES),
    },
    subCategories: [{ type: String }],
    description: { type: String, default: '', maxlength: [2000, 'Description cannot exceed 2000 characters.'] },
    experience: { type: Number, default: 0, min: [0, 'Experience cannot be negative.'] },
    qualifications: [{ type: String }],
    registrationNumber: { type: String, default: '' },
    address: {
      street: { type: String, default: '' },
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      pincode: { type: String, default: '' },
      country: { type: String, default: 'India' },
    },
    // FIX M-5: location is optional — no default [0,0] to avoid Gulf of Guinea results
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: undefined },
    },
    website: { type: String, default: '' },
    services: [
      {
        name: { type: String, required: true },
        description: { type: String, default: '' },
        price: { type: Number, default: 0 },
        duration: { type: Number, default: 30 },
        isActive: { type: Boolean, default: true },
      },
    ],
    consultationFee: { type: Number, default: 0 },
    profileImage: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
    gallery: [galleryItemSchema],
    workingHours: [workingHoursSchema],
    status: {
      type: String,
      enum: Object.values(VENDOR_STATUS),
      default: VENDOR_STATUS.PENDING,
    },
    isMobileVerified: { type: Boolean, default: false },
    isEmailVerified: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    isProfileComplete: { type: Boolean, default: false },
    adminNotes: { type: String, default: '' },
    approvedAt: { type: Date, default: null },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser', default: null },
    rejectionReason: { type: String, default: '' },
    pendingChanges: { type: mongoose.Schema.Types.Mixed, default: null },
    pendingChangesStatus: {
      type: String,
      enum: ['none', 'pending', 'approved', 'rejected'],
      default: 'none',
    },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0 },
    // FIX H-5: Use named string keys — MongoDB requires string document keys.
    // Numeric keys (1,2,3) are silently coerced to strings but cause mismatch
    // in aggregation $set operations. Named keys are unambiguous.
    ratingBreakdown: {
      r1: { type: Number, default: 0 },
      r2: { type: Number, default: 0 },
      r3: { type: Number, default: 0 },
      r4: { type: Number, default: 0 },
      r5: { type: Number, default: 0 },
    },
    currentSubscription: { type: mongoose.Schema.Types.ObjectId, ref: 'Subscription', default: null },
    subscriptionPlan: {
      type: String,
      enum: Object.values(SUBSCRIPTION_PLANS),
      default: SUBSCRIPTION_PLANS.BASIC,
    },
    totalLeads: { type: Number, default: 0 },
    totalAppointments: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    monthlyLeadsCount: { type: Number, default: 0 },
    leadCountResetDate: { type: Date, default: Date.now },
    otp: { type: String, select: false },
    otpExpires: { type: Date, select: false },
    otpPurpose: { type: String, select: false },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    refreshToken: { type: String, select: false },
    notificationPreferences: {
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
    },
    lastLogin: { type: Date, default: null },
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

// ─── Indexes (no duplicates — email/mobile unique:true already indexed) ──
vendorSchema.index({ status: 1 });
vendorSchema.index({ category: 1 });
vendorSchema.index({ isFeatured: 1 });
vendorSchema.index({ averageRating: -1 });
// Sparse 2dsphere — only indexes documents that have coordinates set
vendorSchema.index({ location: '2dsphere' }, { sparse: true });
vendorSchema.index({ clinicName: 'text', doctorName: 'text', description: 'text' });
vendorSchema.index({ 'address.city': 1 });
vendorSchema.index({ createdAt: -1 });

// ─── Pre-save Hook ─────────────────────────────────────────
vendorSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
  next();
});

// ─── Instance Methods ─────────────────────────────────────
vendorSchema.methods.comparePassword = async function (candidatePassword) {
  // FIX M-7: Guard against calling compare when password wasn't selected
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// FIX C-3: timing-safe OTP comparison
vendorSchema.methods.isOTPValid = function (otp) {
  if (!this.otp || !this.otpExpires || new Date() > this.otpExpires) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(String(this.otp)), Buffer.from(String(otp)));
  } catch {
    return false;
  }
};

const Vendor = mongoose.model('Vendor', vendorSchema);
module.exports = Vendor;
