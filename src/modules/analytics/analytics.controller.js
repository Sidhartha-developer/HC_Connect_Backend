// analytics.controller.js
const analyticsService = require('./analytics.service');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse } = require('../../utils/apiResponse');

const getPlatformOverview = asyncHandler(async (req, res) => {
  const data = await analyticsService.getPlatformOverview();
  return ApiResponse.success(res, 'Platform overview fetched.', data);
});

const getRevenueAnalytics = asyncHandler(async (req, res) => {
  const data = await analyticsService.getRevenueAnalytics({
    period: req.query.period,
    year: req.query.year,
  });
  return ApiResponse.success(res, 'Revenue analytics fetched.', data);
});

const getVendorAnalytics = asyncHandler(async (req, res) => {
  const vendorId = req.params.vendorId || req.user._id.toString();
  const data = await analyticsService.getVendorAnalytics({ vendorId, period: req.query.period });
  return ApiResponse.success(res, 'Vendor analytics fetched.', data);
});

const getUserGrowth = asyncHandler(async (req, res) => {
  const data = await analyticsService.getUserGrowth({ period: req.query.period });
  return ApiResponse.success(res, 'User growth fetched.', data);
});

const getLeadFunnel = asyncHandler(async (req, res) => {
  const data = await analyticsService.getLeadFunnel();
  return ApiResponse.success(res, 'Lead funnel fetched.', data);
});

const getTopVendors = asyncHandler(async (req, res) => {
  const data = await analyticsService.getTopVendors({ limit: req.query.limit, sortBy: req.query.sortBy });
  return ApiResponse.success(res, 'Top vendors fetched.', { vendors: data });
});

const getAppointmentStats = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAppointmentStats();
  return ApiResponse.success(res, 'Appointment stats fetched.', data);
});

module.exports = {
  getPlatformOverview, getRevenueAnalytics, getVendorAnalytics,
  getUserGrowth, getLeadFunnel, getTopVendors, getAppointmentStats,
};
