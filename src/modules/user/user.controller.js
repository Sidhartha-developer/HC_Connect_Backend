const userService = require('./user.service');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse, paginationMeta } = require('../../utils/apiResponse');
const MESSAGES = require('../../constants/messages');

// ─── User self-service ─────────────────────────────────────
const getMyProfile = asyncHandler(async (req, res) => {
  const user = await userService.getProfile(req.user._id);
  return ApiResponse.success(res, MESSAGES.USER_FETCHED, { user });
});

const updateMyProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user._id, req.body);
  return ApiResponse.success(res, MESSAGES.USER_UPDATED, { user });
});

const updateAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw require('../../utils/AppError').badRequest('No file uploaded.');
  const user = await userService.updateAvatar(req.user._id, req.file);
  return ApiResponse.success(res, MESSAGES.UPLOAD_SUCCESS, { user });
});

const getMyDashboard = asyncHandler(async (req, res) => {
  const stats = await userService.getDashboardStats(req.user._id);
  return ApiResponse.success(res, MESSAGES.FETCHED, { stats });
});

// ─── Saved Vendors ─────────────────────────────────────────
const getSavedVendors = asyncHandler(async (req, res) => {
  const vendors = await userService.getSavedVendors(req.user._id);
  return ApiResponse.success(res, MESSAGES.VENDORS_FETCHED, { vendors });
});

const saveVendor = asyncHandler(async (req, res) => {
  const vendors = await userService.addSavedVendor(req.user._id, req.params.vendorId);
  return ApiResponse.success(res, 'Vendor saved successfully.', { savedVendors: vendors });
});

const unsaveVendor = asyncHandler(async (req, res) => {
  const vendors = await userService.removeSavedVendor(req.user._id, req.params.vendorId);
  return ApiResponse.success(res, 'Vendor removed from saved list.', { savedVendors: vendors });
});

// ─── Admin endpoints ───────────────────────────────────────
const getAllUsers = asyncHandler(async (req, res) => {
  const { users, total, page, limit } = await userService.getAllUsers({ query: req.query });
  return ApiResponse.success(
    res,
    MESSAGES.USERS_FETCHED,
    { users },
    200,
    paginationMeta({ total, page, limit })
  );
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  return ApiResponse.success(res, MESSAGES.USER_FETCHED, { user });
});

const blockUser = asyncHandler(async (req, res) => {
  const result = await userService.blockUser(req.params.id);
  return ApiResponse.success(res, result.message);
});

const unblockUser = asyncHandler(async (req, res) => {
  const result = await userService.unblockUser(req.params.id);
  return ApiResponse.success(res, result.message);
});

module.exports = {
  getMyProfile,
  updateMyProfile,
  updateAvatar,
  getMyDashboard,
  getSavedVendors,
  saveVendor,
  unsaveVendor,
  getAllUsers,
  getUserById,
  blockUser,
  unblockUser,
};
