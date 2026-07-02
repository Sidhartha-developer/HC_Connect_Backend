const express = require('express');
const router = express.Router();

const authRoutes          = require('../modules/auth/auth.routes');
const userRoutes          = require('../modules/user/user.routes');
const vendorRoutes        = require('../modules/vendor/vendor.routes');
const categoryRoutes      = require('../modules/category/category.routes');
const leadRoutes          = require('../modules/lead/lead.routes');
const appointmentRoutes   = require('../modules/appointment/appointment.routes');
const reviewRoutes        = require('../modules/review/review.routes');
const blogRoutes          = require('../modules/blog/blog.routes');
const ticketRoutes        = require('../modules/ticket/ticket.routes');
const notificationRoutes  = require('../modules/notification/notification.routes');
const subscriptionRoutes  = require('../modules/subscription/subscription.routes');
const paymentRoutes       = require('../modules/payment/payment.routes');
const adminRoutes         = require('../modules/admin/admin.routes');
const analyticsRoutes     = require('../modules/analytics/analytics.routes');
const affiliateRoutes     = require('../modules/affiliate/affiliate.routes');
const settingsRoutes      = require('../modules/settings/settings.routes');
const loginLogRoutes      = require('../modules/loginLog/loginLog.routes');

// ─── Health check ──────────────────────────────────────────
router.get('/health', (_req, res) => {
  res.json({
    success: true,
    message: 'HC Connect API is running.',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// ─── Module routes ─────────────────────────────────────────
router.use('/auth',           authRoutes);
router.use('/users',          userRoutes);
router.use('/vendors',        vendorRoutes);
router.use('/categories',     categoryRoutes);
router.use('/leads',          leadRoutes);
router.use('/appointments',   appointmentRoutes);
router.use('/reviews',        reviewRoutes);
router.use('/blogs',          blogRoutes);
router.use('/tickets',        ticketRoutes);
router.use('/notifications',  notificationRoutes);
router.use('/subscriptions',  subscriptionRoutes);
router.use('/payments',       paymentRoutes);
router.use('/admin',          adminRoutes);
router.use('/analytics',      analyticsRoutes);
router.use('/affiliates',     affiliateRoutes);
router.use('/settings',       settingsRoutes);
router.use('/login-logs',     loginLogRoutes);

module.exports = router;
