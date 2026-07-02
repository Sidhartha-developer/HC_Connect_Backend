const express = require('express');
const router = express.Router();
const ctrl = require('./vendor.controller');
const { authenticate, authorize } = require('../../middlewares/authenticate');
const validate = require('../../middlewares/validate');
const { logActivity } = require('../../middlewares/activityLogger');
const { uploadImage } = require('../../utils/uploadHelper');
const { ROLES } = require('../../constants/enums');
const {
  updateVendorProfileSchema,
  vendorListQuerySchema,
  publicVendorQuerySchema,
  approveVendorSchema,
} = require('./vendor.validators');

// ─── Public routes (static first, dynamic /:id last) ──────
router.get('/featured', ctrl.getFeaturedVendors);
router.get('/public', validate(publicVendorQuerySchema, 'query'), ctrl.getPublicVendors);
router.get('/public/:id', ctrl.getPublicVendorProfile);

// ─── Vendor self-service (/me static paths before /:id) ───
router.get('/me', authenticate, authorize(ROLES.VENDOR), ctrl.getMyProfile);
router.get('/me/dashboard', authenticate, authorize(ROLES.VENDOR), ctrl.getMyDashboard);
router.put('/me', authenticate, authorize(ROLES.VENDOR), validate(updateVendorProfileSchema), ctrl.updateMyProfile);
router.post('/me/profile-image', authenticate, authorize(ROLES.VENDOR), uploadImage.single('image'), ctrl.updateProfileImage);
router.post('/me/gallery', authenticate, authorize(ROLES.VENDOR), uploadImage.single('image'), ctrl.addGalleryImage);
router.delete('/me/gallery/:itemId', authenticate, authorize(ROLES.VENDOR), ctrl.removeGalleryImage);

// ─── Admin routes (static sub-paths before /:id) ──────────
const adminRoles = [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER];

// GET / must come before GET /:id  — no conflict since / != /:id but Express 5 is strict
router.get('/', authenticate, authorize(...adminRoles, ROLES.SALES),
  validate(vendorListQuerySchema, 'query'), ctrl.getAllVendors);

// NOTE: /:id/approve, /:id/block etc are compound paths — Express matches them before bare /:id
router.patch('/:id/approve', authenticate, authorize(...adminRoles),
  validate(approveVendorSchema),
  logActivity('vendor.approve', (req) => ({ approved: req.body.approved })),
  ctrl.approveVendor);

// REMOVED: /:id/pending-changes now lives in admin.routes.js with proper validation (H-2 fix)

router.patch('/:id/block', authenticate, authorize(...adminRoles),
  logActivity('vendor.block'),
  ctrl.blockVendor);

router.patch('/:id/unblock', authenticate, authorize(...adminRoles),
  logActivity('vendor.unblock'),
  ctrl.unblockVendor);

router.patch('/:id/featured', authenticate, authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  logActivity('vendor.featured.toggle'),
  ctrl.toggleFeatured);

// ─── Dynamic param route — always last ────────────────────
router.get('/:id', authenticate, authorize(...adminRoles, ROLES.SALES, ROLES.SUPPORT), ctrl.getVendorById);

module.exports = router;
