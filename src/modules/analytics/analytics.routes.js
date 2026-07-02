const express = require('express');
const router = express.Router();
const ctrl = require('./analytics.controller');
const { authenticate, authorize } = require('../../middlewares/authenticate');
const { ROLES } = require('../../constants/enums');

const adminRoles = [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER];

router.use(authenticate);

/** GET /api/analytics/overview — admin dashboard */
router.get('/overview', authorize(...adminRoles), ctrl.getPlatformOverview);

/** GET /api/analytics/revenue?period=monthly&year=2025 */
router.get('/revenue', authorize(...adminRoles), ctrl.getRevenueAnalytics);

/** GET /api/analytics/users/growth */
router.get('/users/growth', authorize(...adminRoles), ctrl.getUserGrowth);

/** GET /api/analytics/leads/funnel */
router.get('/leads/funnel', authorize(...adminRoles), ctrl.getLeadFunnel);

/** GET /api/analytics/vendors/top?sortBy=leads&limit=10 */
router.get('/vendors/top', authorize(...adminRoles), ctrl.getTopVendors);

/** GET /api/analytics/appointments */
router.get('/appointments', authorize(...adminRoles), ctrl.getAppointmentStats);

/** GET /api/analytics/vendors/:vendorId — admin view any vendor */
router.get('/vendors/:vendorId', authorize(...adminRoles), ctrl.getVendorAnalytics);

/** GET /api/analytics/my — vendor views own analytics */
router.get('/my', authorize(ROLES.VENDOR), ctrl.getVendorAnalytics);

module.exports = router;
