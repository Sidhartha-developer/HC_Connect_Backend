const adminService = require('./admin.service');
const vendorService = require('../vendor/vendor.service');
const notificationService = require('../notification/notification.service');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse, paginationMeta } = require('../../utils/apiResponse');
const { pick } = require('../../utils/helpers');

// ─── Admin User Management ────────────────────────────────
const createAdminUser = asyncHandler(async (req, res) => {
  const admin = await adminService.createAdminUser(req.body, req.user._id.toString());
  return ApiResponse.created(res, 'Admin user created.', { admin });
});

const getAllAdminUsers = asyncHandler(async (req, res) => {
  const { admins, total, page, limit } = await adminService.getAllAdminUsers({ query: req.query });
  return ApiResponse.success(res, 'Admin users fetched.', { admins }, 200, paginationMeta({ total, page, limit }));
});

const updateAdminUser = asyncHandler(async (req, res) => {
  // FIX M-5: service enforces whitelist, controller passes validated body only
  const admin = await adminService.updateAdminUser(req.params.id, req.body);
  return ApiResponse.success(res, 'Admin user updated.', { admin });
});

const deleteAdminUser = asyncHandler(async (req, res) => {
  const result = await adminService.deleteAdminUser(req.params.id, req.user._id.toString());
  return ApiResponse.success(res, result.message);
});

// ─── Vendor pending changes ───────────────────────────────
const approvePendingChanges = asyncHandler(async (req, res) => {
  const result = await vendorService.approvePendingChanges(
    req.params.id,
    req.body.approved,
    req.user._id
  );
  return ApiResponse.success(res, result.message);
});

// ─── CRM ─────────────────────────────────────────────────
const createCRMRecord = asyncHandler(async (req, res) => {
  const record = await adminService.createCRMRecord(req.body, req.user._id.toString());
  return ApiResponse.created(res, 'CRM record created.', { record });
});

const getCRMRecords = asyncHandler(async (req, res) => {
  const { records, total, page, limit } = await adminService.getCRMRecords({
    query: req.query, adminId: req.user._id.toString(), role: req.userRole,
  });
  return ApiResponse.success(res, 'CRM records fetched.', { records }, 200, paginationMeta({ total, page, limit }));
});

const updateCRMRecord = asyncHandler(async (req, res) => {
  const record = await adminService.updateCRMRecord(req.params.id, req.body);
  return ApiResponse.success(res, 'CRM record updated.', { record });
});

const addCRMNote = asyncHandler(async (req, res) => {
  const record = await adminService.addCRMNote(req.params.id, req.body.note, req.user._id.toString());
  return ApiResponse.success(res, 'Note added.', { record });
});

const getFollowUps = asyncHandler(async (req, res) => {
  const records = await adminService.getFollowUps(req.user._id.toString());
  return ApiResponse.success(res, 'Follow-ups fetched.', { records });
});

// ─── Activity Logs ────────────────────────────────────────
const getActivityLogs = asyncHandler(async (req, res) => {
  const { logs, total, page, limit } = await adminService.getActivityLogs({ query: req.query });
  return ApiResponse.success(res, 'Activity logs fetched.', { logs }, 200, paginationMeta({ total, page, limit }));
});

// ─── Broadcast (FIX C-5: body validated by broadcastSchema upstream) ──
const broadcast = asyncHandler(async (req, res) => {
  const { recipientModel, type, title, body, data } = req.body;
  const result = await notificationService.broadcast({ recipientModel, type, title, body, data: data || {} });
  return ApiResponse.success(res, `Broadcast sent to ${result.sent} recipients.`, result);
});

module.exports = {
  createAdminUser, getAllAdminUsers, updateAdminUser, deleteAdminUser,
  approvePendingChanges,
  createCRMRecord, getCRMRecords, updateCRMRecord, addCRMNote, getFollowUps,
  getActivityLogs, broadcast,
};
