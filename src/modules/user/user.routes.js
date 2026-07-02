const express = require('express');
const router = express.Router();

const ctrl = require('./user.controller');
const { authenticate, authorize } = require('../../middlewares/authenticate');
const validate = require('../../middlewares/validate');
const { uploadImage } = require('../../utils/uploadHelper');
const { ROLES } = require('../../constants/enums');
const { updateProfileSchema, userListQuerySchema, savedVendorSchema } = require('./user.validators');

// ─── Authenticated User Routes ─────────────────────────────
router.use(authenticate);

/**
 * @route  GET /api/users/me
 * @desc   Get current user profile
 * @access Private (user)
 */
router.get('/me', authorize(ROLES.USER), ctrl.getMyProfile);

/**
 * @route  GET /api/users/dashboard
 * @desc   Get user dashboard stats
 * @access Private (user)
 */
router.get('/dashboard', authorize(ROLES.USER), ctrl.getMyDashboard);

/**
 * @route  PUT /api/users/me
 * @desc   Update current user profile
 * @access Private (user)
 */
router.put('/me', authorize(ROLES.USER), validate(updateProfileSchema), ctrl.updateMyProfile);

/**
 * @route  POST /api/users/me/avatar
 * @desc   Upload/update profile avatar
 * @access Private (user)
 */
router.post('/me/avatar', authorize(ROLES.USER), uploadImage.single('avatar'), ctrl.updateAvatar);

/**
 * @route  GET /api/users/saved-vendors
 * @desc   Get saved/bookmarked vendors
 * @access Private (user)
 */
router.get('/saved-vendors', authorize(ROLES.USER), ctrl.getSavedVendors);

/**
 * @route  POST /api/users/saved-vendors/:vendorId
 * @desc   Save a vendor
 * @access Private (user)
 */
router.post(
  '/saved-vendors/:vendorId',
  authorize(ROLES.USER),
  validate(savedVendorSchema, 'params'),
  ctrl.saveVendor
);

/**
 * @route  DELETE /api/users/saved-vendors/:vendorId
 * @desc   Remove saved vendor
 * @access Private (user)
 */
router.delete(
  '/saved-vendors/:vendorId',
  authorize(ROLES.USER),
  validate(savedVendorSchema, 'params'),
  ctrl.unsaveVendor
);

// ─── Admin Routes ──────────────────────────────────────────

/**
 * @route  GET /api/users
 * @desc   List all users (admin)
 * @access Private (admin+)
 */
router.get(
  '/',
  authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate(userListQuerySchema, 'query'),
  ctrl.getAllUsers
);

/**
 * @route  GET /api/users/:id
 * @desc   Get a user by ID (admin)
 * @access Private (admin+)
 */
router.get(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.SALES, ROLES.SUPPORT),
  ctrl.getUserById
);

/**
 * @route  PATCH /api/users/:id/block
 * @desc   Block a user
 * @access Private (admin+)
 */
router.patch(
  '/:id/block',
  authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER),
  ctrl.blockUser
);

/**
 * @route  PATCH /api/users/:id/unblock
 * @desc   Unblock a user
 * @access Private (admin+)
 */
router.patch(
  '/:id/unblock',
  authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER),
  ctrl.unblockUser
);

module.exports = router;
