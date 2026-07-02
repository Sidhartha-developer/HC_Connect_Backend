// review.controller.js
const reviewService = require('./review.service');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse, paginationMeta } = require('../../utils/apiResponse');
const MESSAGES = require('../../constants/messages');

const createReview = asyncHandler(async (req, res) => {
  const review = await reviewService.createReview({ userId: req.user._id.toString(), ...req.body, vendorId: req.body.vendorId });
  return ApiResponse.created(res, MESSAGES.REVIEW_CREATED, { review });
});

const getVendorReviews = asyncHandler(async (req, res) => {
  const { reviews, total, page, limit } = await reviewService.getVendorReviews({ vendorId: req.params.vendorId, query: req.query });
  return ApiResponse.success(res, MESSAGES.REVIEWS_FETCHED, { reviews }, 200, paginationMeta({ total, page, limit }));
});

const deleteReview = asyncHandler(async (req, res) => {
  const result = await reviewService.deleteReview(req.params.id, req.user._id.toString(), req.userRole);
  return ApiResponse.success(res, result.message);
});

const addVendorReply = asyncHandler(async (req, res) => {
  const review = await reviewService.addVendorReply(req.params.id, req.body.text, req.user._id.toString());
  return ApiResponse.success(res, 'Reply added.', { review });
});

const getAllReviews = asyncHandler(async (req, res) => {
  const { reviews, total, page, limit } = await reviewService.getAllReviews({ query: req.query });
  return ApiResponse.success(res, MESSAGES.REVIEWS_FETCHED, { reviews }, 200, paginationMeta({ total, page, limit }));
});

const toggleApproval = asyncHandler(async (req, res) => {
  const review = await reviewService.toggleApproval(req.params.id);
  return ApiResponse.success(res, `Review ${review.isApproved ? 'approved' : 'unapproved'}.`, { review });
});

module.exports = { createReview, getVendorReviews, deleteReview, addVendorReply, getAllReviews, toggleApproval };
