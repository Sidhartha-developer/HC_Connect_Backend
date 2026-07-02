// payment.controller.js
const paymentService = require('./payment.service');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse, paginationMeta } = require('../../utils/apiResponse');
const MESSAGES = require('../../constants/messages');
const { ROLES } = require('../../constants/enums');

const initiatePayment = asyncHandler(async (req, res) => {
  const payerModel = req.userRole === ROLES.VENDOR ? 'Vendor' : 'User';
  const result = await paymentService.initiatePayment({
    payerId: req.user._id.toString(),
    payerModel,
    ...req.body,
  });
  return ApiResponse.created(res, 'Payment initiated.', result);
});

const verifyPayment = asyncHandler(async (req, res) => {
  const payment = await paymentService.verifyPayment(req.body);
  return ApiResponse.success(res, MESSAGES.PAYMENT_SUCCESS, { payment });
});

const getMyPayments = asyncHandler(async (req, res) => {
  const { payments, total, page, limit } = await paymentService.getMyPayments({
    payerId: req.user._id.toString(),
    query: req.query,
  });
  return ApiResponse.success(res, MESSAGES.PAYMENTS_FETCHED, { payments }, 200,
    paginationMeta({ total, page, limit }));
});

const getPaymentById = asyncHandler(async (req, res) => {
  const payment = await paymentService.getPaymentById(
    req.params.id, req.user._id.toString(), req.userRole,
  );
  return ApiResponse.success(res, 'Payment fetched.', { payment });
});

const processRefund = asyncHandler(async (req, res) => {
  const payment = await paymentService.processRefund(req.body, req.user._id.toString());
  return ApiResponse.success(res, MESSAGES.PAYMENT_REFUNDED, { payment });
});

const getAllPayments = asyncHandler(async (req, res) => {
  const { payments, total, page, limit } = await paymentService.getAllPayments({ query: req.query });
  return ApiResponse.success(res, MESSAGES.PAYMENTS_FETCHED, { payments }, 200,
    paginationMeta({ total, page, limit }));
});

const getRevenueStats = asyncHandler(async (req, res) => {
  const stats = await paymentService.getRevenueStats();
  return ApiResponse.success(res, 'Revenue stats fetched.', { stats });
});

module.exports = {
  initiatePayment, verifyPayment, getMyPayments, getPaymentById,
  processRefund, getAllPayments, getRevenueStats,
};
