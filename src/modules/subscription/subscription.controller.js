// subscription.controller.js
const subscriptionService = require('./subscription.service');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse, paginationMeta } = require('../../utils/apiResponse');
const MESSAGES = require('../../constants/messages');

const getPlanPricing = asyncHandler(async (req, res) => {
  const plans = await subscriptionService.getPlanPricing();
  return ApiResponse.success(res, 'Plans fetched.', { plans });
});

const createSubscription = asyncHandler(async (req, res) => {
  const subscription = await subscriptionService.createSubscription({
    vendorId: req.user._id.toString(),
    ...req.body,
  });
  return ApiResponse.created(res, MESSAGES.SUBSCRIPTION_CREATED, { subscription });
});

const getMySubscription = asyncHandler(async (req, res) => {
  const subscription = await subscriptionService.getMySubscription(req.user._id.toString());
  return ApiResponse.success(res, MESSAGES.SUBSCRIPTION_FETCHED, { subscription });
});

const getSubscriptionHistory = asyncHandler(async (req, res) => {
  const { subscriptions, total, page, limit } = await subscriptionService.getSubscriptionHistory(
    req.user._id.toString(), req.query,
  );
  return ApiResponse.success(res, 'Subscription history fetched.', { subscriptions }, 200,
    paginationMeta({ total, page, limit }));
});

const cancelSubscription = asyncHandler(async (req, res) => {
  const result = await subscriptionService.cancelSubscription(req.user._id.toString());
  return ApiResponse.success(res, result.message);
});

const getAllSubscriptions = asyncHandler(async (req, res) => {
  const { subscriptions, total, page, limit } = await subscriptionService.getAllSubscriptions({ query: req.query });
  return ApiResponse.success(res, 'Subscriptions fetched.', { subscriptions }, 200,
    paginationMeta({ total, page, limit }));
});

module.exports = {
  getPlanPricing, createSubscription, getMySubscription,
  getSubscriptionHistory, cancelSubscription, getAllSubscriptions,
};
