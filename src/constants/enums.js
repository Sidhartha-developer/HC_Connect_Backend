// ─── User Roles ───────────────────────────────────────────
const ROLES = {
  USER: 'user',
  VENDOR: 'vendor',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin',
  MANAGER: 'manager',
  SALES: 'sales',
  SUPPORT: 'support',
};

// ─── Healthcare Categories ─────────────────────────────────
const HEALTHCARE_CATEGORIES = {
  ALLOPATHY: 'Allopathy',
  HOMEOPATHY: 'Homeopathy',
  AYURVEDA: 'Ayurveda',
  SKIN_HAIR_AESTHETIC: 'Skin, Hair & Aesthetic Treatments',
  NUTRITION_WELLNESS: 'Nutrition & Wellness',
};

// ─── Vendor Status ────────────────────────────────────────
const VENDOR_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  BLOCKED: 'blocked',
  SUSPENDED: 'suspended',
};

// ─── User Status ──────────────────────────────────────────
const USER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  BLOCKED: 'blocked',
  UNVERIFIED: 'unverified',
};

// ─── Lead Status ──────────────────────────────────────────
const LEAD_STATUS = {
  NEW: 'new',
  CONTACTED: 'contacted',
  QUALIFIED: 'qualified',
  CONVERTED: 'converted',
  CLOSED: 'closed',
};

// ─── Appointment Status ───────────────────────────────────
const APPOINTMENT_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  RESCHEDULED: 'rescheduled',
};

// ─── Subscription Plans ───────────────────────────────────
const SUBSCRIPTION_PLANS = {
  BASIC: 'basic',
  STANDARD: 'standard',
  PREMIUM: 'premium',
};

// ─── Subscription Status ──────────────────────────────────
const SUBSCRIPTION_STATUS = {
  ACTIVE: 'active',
  EXPIRED: 'expired',
  CANCELLED: 'cancelled',
  TRIAL: 'trial',
};

// ─── Payment Status ───────────────────────────────────────
const PAYMENT_STATUS = {
  PENDING: 'pending',
  SUCCESS: 'success',
  FAILED: 'failed',
  REFUNDED: 'refunded',
  PARTIAL_REFUND: 'partial_refund',
};

// ─── Payment Types ────────────────────────────────────────
const PAYMENT_TYPE = {
  SUBSCRIPTION: 'subscription',
  CONSULTATION: 'consultation',
  COMMISSION: 'commission',
};

// ─── Ticket Status ────────────────────────────────────────
const TICKET_STATUS = {
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
};

// ─── Ticket Priority ──────────────────────────────────────
const TICKET_PRIORITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
};

// ─── Notification Types ───────────────────────────────────
const NOTIFICATION_TYPE = {
  LEAD: 'lead',
  APPOINTMENT: 'appointment',
  SUBSCRIPTION: 'subscription',
  PAYMENT: 'payment',
  SUPPORT: 'support',
  SYSTEM: 'system',
  REVIEW: 'review',
};

// ─── Notification Channels ────────────────────────────────
const NOTIFICATION_CHANNEL = {
  EMAIL: 'email',
  SMS: 'sms',
  PUSH: 'push',
  IN_APP: 'in_app',
};

// ─── OTP Purposes ─────────────────────────────────────────
const OTP_PURPOSE = {
  REGISTRATION: 'registration',
  LOGIN: 'login',
  FORGOT_PASSWORD: 'forgot_password',
  MOBILE_VERIFY: 'mobile_verify',
};

// ─── Blog Status ──────────────────────────────────────────
const BLOG_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
};

// ─── Profile Change Status ────────────────────────────────
const PROFILE_CHANGE_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

module.exports = {
  ROLES,
  HEALTHCARE_CATEGORIES,
  VENDOR_STATUS,
  USER_STATUS,
  LEAD_STATUS,
  APPOINTMENT_STATUS,
  SUBSCRIPTION_PLANS,
  SUBSCRIPTION_STATUS,
  PAYMENT_STATUS,
  PAYMENT_TYPE,
  TICKET_STATUS,
  TICKET_PRIORITY,
  NOTIFICATION_TYPE,
  NOTIFICATION_CHANNEL,
  OTP_PURPOSE,
  BLOG_STATUS,
  PROFILE_CHANGE_STATUS,
};
