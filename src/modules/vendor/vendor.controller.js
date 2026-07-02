const vendorService = require('./vendor.service');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse, paginationMeta } = require('../../utils/apiResponse');
const AppError = require('../../utils/AppError');
const MESSAGES = require('../../constants/messages');

// ─── Public ────────────────────────────────────────────────
const getPublicVendors = asyncHandler(async (req, res) => {
  const { vendors, total, page, limit } = await vendorService.getPublicVendors({ query: req.query });
  return ApiResponse.success(res, MESSAGES.VENDORS_FETCHED, { vendors }, 200,
    paginationMeta({ total, page, limit }));
});

const getPublicVendorProfile = asyncHandler(async (req, res) => {
  const vendor = await vendorService.getPublicVendorProfile(req.params.id);
  return ApiResponse.success(res, MESSAGES.VENDOR_FETCHED, { vendor });
});

const getFeaturedVendors = asyncHandler(async (req, res) => {
  const vendors = await vendorService.getFeaturedVendors();
  return ApiResponse.success(res, MESSAGES.VENDORS_FETCHED, { vendors });
});

// ─── Vendor self-service ───────────────────────────────────
const getMyProfile = asyncHandler(async (req, res) => {
  const vendor = await vendorService.getMyProfile(req.user._id);
  return ApiResponse.success(res, MESSAGES.VENDOR_FETCHED, { vendor });
});

const getMyDashboard = asyncHandler(async (req, res) => {
  const stats = await vendorService.getVendorDashboardStats(req.user._id);
  return ApiResponse.success(res, MESSAGES.FETCHED, { stats });
});

const updateMyProfile = asyncHandler(async (req, res) => {
  const result = await vendorService.updateMyProfile(req.user._id, req.body);
  return ApiResponse.success(res, result.message);
});

const updateProfileImage = asyncHandler(async (req, res) => {
  if (!req.file) throw AppError.badRequest('No file uploaded.');
  const vendor = await vendorService.updateProfileImage(req.user._id, req.file);
  return ApiResponse.success(res, MESSAGES.UPLOAD_SUCCESS, { profileImage: vendor.profileImage });
});

const addGalleryImage = asyncHandler(async (req, res) => {
  if (!req.file) throw AppError.badRequest('No file uploaded.');
  const vendor = await vendorService.addGalleryImage(
    req.user._id, req.file, req.body.caption
  );
  return ApiResponse.success(res, 'Gallery image added.', { gallery: vendor.gallery });
});

const removeGalleryImage = asyncHandler(async (req, res) => {
  await vendorService.removeGalleryImage(req.user._id, req.params.itemId);
  return ApiResponse.success(res, 'Gallery image removed.');
});

// ─── Admin ─────────────────────────────────────────────────
const getAllVendors = asyncHandler(async (req, res) => {
  const { vendors, total, page, limit } = await vendorService.getAllVendors({ query: req.query });
  return ApiResponse.success(res, MESSAGES.VENDORS_FETCHED, { vendors }, 200,
    paginationMeta({ total, page, limit }));
});

const getVendorById = asyncHandler(async (req, res) => {
  const vendor = await vendorService.getVendorById(req.params.id);
  return ApiResponse.success(res, MESSAGES.VENDOR_FETCHED, { vendor });
});

const approveVendor = asyncHandler(async (req, res) => {
  const result = await vendorService.approveVendor(req.params.id, req.body, req.user._id);
  return ApiResponse.success(res, result.message);
});

const approvePendingChanges = asyncHandler(async (req, res) => {
  const result = await vendorService.approvePendingChanges(
    req.params.id, req.body.approved, req.user._id
  );
  return ApiResponse.success(res, result.message);
});

const blockVendor = asyncHandler(async (req, res) => {
  const result = await vendorService.blockVendor(req.params.id);
  return ApiResponse.success(res, result.message);
});

const unblockVendor = asyncHandler(async (req, res) => {
  const result = await vendorService.unblockVendor(req.params.id);
  return ApiResponse.success(res, result.message);
});

const toggleFeatured = asyncHandler(async (req, res) => {
  const result = await vendorService.toggleFeatured(req.params.id);
  return ApiResponse.success(res, `Featured status updated.`, result);
});

module.exports = {
  getPublicVendors, getPublicVendorProfile, getFeaturedVendors,
  getMyProfile, getMyDashboard, updateMyProfile, updateProfileImage,
  addGalleryImage, removeGalleryImage,
  getAllVendors, getVendorById, approveVendor, approvePendingChanges,
  blockVendor, unblockVendor, toggleFeatured,
};
