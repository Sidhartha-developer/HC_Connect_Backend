const crypto = require('crypto');
const Payment = require('./payment.model');
const { parsePagination, parseSort } = require('../../utils/pagination');
const AppError = require('../../utils/AppError');
const MESSAGES = require('../../constants/messages');
const { PAYMENT_STATUS, ROLES } = require('../../constants/enums');
const config = require('../../config');
const logger = require('../../utils/logger');

const SORT_WHITELIST = { createdAt: 1, amount: 1, status: 1, type: 1 };

/**
 * FIX C-2 + C-4: Timing-safe Razorpay signature verification.
 * Throws if keySecret is missing — never silently passes.
 */
const verifyRazorpaySignature = (orderId, paymentId, signature) => {
  const keySecret = config.payment.razorpayKeySecret;
  // C-4: keySecret is now required at startup (config/index.js) — this is a guard
  if (!keySecret) {
    throw AppError.internal('Payment gateway is not configured. Contact support.');
  }
  const body = `${orderId}|${paymentId}`;
  const expected = crypto.createHmac('sha256', keySecret).update(body).digest('hex');
  // C-2: Timing-safe comparison — prevents timing attacks on signature verification
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'));
  } catch {
    // Buffers differ in length = definitely not equal
    return false;
  }
};

class PaymentService {
  async initiatePayment({ payerId, payerModel, type, amount, currency, subscriptionId, appointmentId, description, gateway }) {
    const payment = await Payment.create({
      paidBy: payerId,
      paidByModel: payerModel,
      type,
      amount,
      currency: currency || 'INR',
      status: PAYMENT_STATUS.PENDING,
      gateway: gateway || 'razorpay',
      subscription: subscriptionId || null,
      appointment: appointmentId || null,
      description,
    });

    return {
      paymentId: payment._id,
      invoiceNumber: payment.invoiceNumber,
      amount: payment.amount,
      currency: payment.currency,
    };
  }

  async verifyPayment({ paymentId, gatewayOrderId, gatewayPaymentId, gatewaySignature }) {
    const payment = await Payment.findById(paymentId);
    if (!payment) throw AppError.notFound(MESSAGES.PAYMENT_NOT_FOUND);
    if (payment.status === PAYMENT_STATUS.SUCCESS) return payment; // idempotent

    const valid = verifyRazorpaySignature(gatewayOrderId, gatewayPaymentId, gatewaySignature);
    if (!valid) {
      await Payment.findByIdAndUpdate(paymentId, { $set: { status: PAYMENT_STATUS.FAILED } }, { runValidators: true, context: 'query' });
      throw AppError.badRequest('Payment verification failed. Invalid signature.');
    }

    const updated = await Payment.findByIdAndUpdate(
      paymentId,
      {
        $set: {
          status: PAYMENT_STATUS.SUCCESS,
          gatewayOrderId,
          gatewayPaymentId,
          gatewaySignature,
        },
      },
      { new: true }
    );

    if (updated.subscription) {
      await require('../subscription/subscription.model').findByIdAndUpdate(
        updated.subscription,
        { $set: { payment: paymentId } }
      );
    }

    return updated;
  }

  async getMyPayments({ payerId, query }) {
    const { page, limit } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);
    const skip = (page - 1) * limit;
    const filter = { paidBy: payerId };
    if (query.status) filter.status = query.status;
    if (query.type) filter.type = query.type;

    const [payments, total] = await Promise.all([
      Payment.find(filter).sort(sort).skip(skip).limit(limit)
        .select('-gatewaySignature -gatewayResponse').lean(),
      Payment.countDocuments(filter),
    ]);
    return { payments, total, page, limit };
  }

  async getPaymentById(paymentId, requesterId, requesterRole) {
    const payment = await Payment.findById(paymentId)
      .select('-gatewaySignature -gatewayResponse')
      .populate('subscription', 'plan status')
      .populate('appointment', 'date timeSlot status');
    if (!payment) throw AppError.notFound(MESSAGES.PAYMENT_NOT_FOUND);

    const isAdmin = [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER].includes(requesterRole);
    if (!isAdmin && payment.paidBy.toString() !== requesterId) {
      throw AppError.forbidden(MESSAGES.AUTH_FORBIDDEN);
    }
    return payment;
  }

  async processRefund({ paymentId, amount, reason }, adminId) {
    const payment = await Payment.findById(paymentId);
    if (!payment) throw AppError.notFound(MESSAGES.PAYMENT_NOT_FOUND);
    if (payment.status !== PAYMENT_STATUS.SUCCESS) {
      throw AppError.badRequest('Only successful payments can be refunded.');
    }
    if (amount > payment.amount) {
      throw AppError.badRequest('Refund amount cannot exceed the original payment amount.');
    }

    const newStatus = amount === payment.amount ? PAYMENT_STATUS.REFUNDED : PAYMENT_STATUS.PARTIAL_REFUND;
    const updated = await Payment.findByIdAndUpdate(
      paymentId,
      {
        $set: {
          status: newStatus,
          refundAmount: amount,
          refundedAt: new Date(),
          refundReason: reason,
        },
      },
      { new: true }
    );

    logger.info(`Refund of ₹${amount} processed for payment ${paymentId} by admin ${adminId}`);
    return updated;
  }

  async getAllPayments({ query }) {
    const { page, limit } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);
    const skip = (page - 1) * limit;
    const filter = {};
    if (query.status) filter.status = query.status;
    if (query.type) filter.type = query.type;
    if (query.dateFrom || query.dateTo) {
      filter.createdAt = {};
      if (query.dateFrom) filter.createdAt.$gte = new Date(query.dateFrom);
      if (query.dateTo) filter.createdAt.$lte = new Date(query.dateTo);
    }

    const [payments, total] = await Promise.all([
      Payment.find(filter).sort(sort).skip(skip).limit(limit)
        .select('-gatewaySignature -gatewayResponse').lean(),
      Payment.countDocuments(filter),
    ]);
    return { payments, total, page, limit };
  }

  async getRevenueStats() {
    const now = new Date();
    const startOfDay = new Date(now); startOfDay.setHours(0, 0, 0, 0);
    const startOfWeek = new Date(now); startOfWeek.setDate(now.getDate() - now.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const agg = await Payment.aggregate([
      { $match: { status: PAYMENT_STATUS.SUCCESS } },
      {
        $facet: {
          daily: [
            { $match: { createdAt: { $gte: startOfDay } } },
            { $group: { _id: '$type', total: { $sum: '$amount' } } },
          ],
          weekly: [
            { $match: { createdAt: { $gte: startOfWeek } } },
            { $group: { _id: '$type', total: { $sum: '$amount' } } },
          ],
          monthly: [
            { $match: { createdAt: { $gte: startOfMonth } } },
            { $group: { _id: '$type', total: { $sum: '$amount' } } },
          ],
          yearly: [
            { $match: { createdAt: { $gte: startOfYear } } },
            { $group: { _id: '$type', total: { $sum: '$amount' } } },
          ],
          overall: [{ $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }],
        },
      },
    ]);

    const format = (arr) => arr.reduce((acc, cur) => { acc[cur._id] = cur.total; return acc; }, {});
    const result = agg[0];
    return {
      daily: format(result.daily),
      weekly: format(result.weekly),
      monthly: format(result.monthly),
      yearly: format(result.yearly),
      overall: result.overall[0] || { total: 0, count: 0 },
    };
  }
}

module.exports = new PaymentService();
