const mongoose = require('mongoose');
const { LRUCache } = require('lru-cache');
const User = require('../user/user.model');
const Vendor = require('../vendor/vendor.model');
const Lead = require('../lead/lead.model');
const Appointment = require('../appointment/appointment.model');
const Payment = require('../payment/payment.model');
const Review = require('../review/review.model');
const Subscription = require('../subscription/subscription.model');
const { PAYMENT_STATUS, VENDOR_STATUS, USER_STATUS, APPOINTMENT_STATUS } = require('../../constants/enums');

// FIX M-4: Cache platform overview for 5 minutes — 13 concurrent queries saturate pool
const overviewCache = new LRUCache({ max: 1, ttl: 5 * 60 * 1000 });

// FIX C-1 + M-8: mongoose imported at top; ObjectId always uses `new`
const toObjectId = (id) => new mongoose.Types.ObjectId(id);

class AnalyticsService {
  async getPlatformOverview() {
    // FIX M-4: Return cached result if available — avoids 13 concurrent DB queries per request
    const cached = overviewCache.get('overview');
    if (cached) return cached;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    const [
      totalVendors,
      activeVendors,
      pendingVendors,
      totalUsers,
      activeUsers,
      totalLeads,
      leadsThisMonth,
      totalAppointments,
      appointmentsThisMonth,
      totalRevenue,
      revenueThisMonth,
      revenueLastMonth,
      activeSubscriptions,
    ] = await Promise.all([
      Vendor.countDocuments(),
      Vendor.countDocuments({ status: VENDOR_STATUS.APPROVED }),
      Vendor.countDocuments({ status: VENDOR_STATUS.PENDING }),
      User.countDocuments(),
      User.countDocuments({ status: USER_STATUS.ACTIVE }),
      Lead.countDocuments(),
      Lead.countDocuments({ createdAt: { $gte: startOfMonth } }),
      Appointment.countDocuments(),
      Appointment.countDocuments({ createdAt: { $gte: startOfMonth } }),
      Payment.aggregate([
        { $match: { status: PAYMENT_STATUS.SUCCESS } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Payment.aggregate([
        { $match: { status: PAYMENT_STATUS.SUCCESS, createdAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Payment.aggregate([
        { $match: { status: PAYMENT_STATUS.SUCCESS, createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Subscription.countDocuments({ status: 'active' }),
    ]);

    const revTotal = totalRevenue[0]?.total || 0;
    const revThis = revenueThisMonth[0]?.total || 0;
    const revLast = revenueLastMonth[0]?.total || 0;
    const revenueGrowth = revLast > 0 ? Math.round(((revThis - revLast) / revLast) * 100) : 100;

    const result = {
      vendors: { total: totalVendors, active: activeVendors, pending: pendingVendors },
      users: { total: totalUsers, active: activeUsers },
      leads: { total: totalLeads, thisMonth: leadsThisMonth },
      appointments: { total: totalAppointments, thisMonth: appointmentsThisMonth },
      revenue: { total: revTotal, thisMonth: revThis, lastMonth: revLast, growthPercent: revenueGrowth },
      subscriptions: { active: activeSubscriptions },
    };
    overviewCache.set('overview', result);
    return result;
  }

  async getRevenueAnalytics({ period = 'monthly', year }) {
    const targetYear = parseInt(year) || new Date().getFullYear();
    let groupFormat, startDate;

    if (period === 'daily') {
      startDate = new Date(targetYear, new Date().getMonth(), 1);
      groupFormat = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } };
    } else if (period === 'weekly') {
      startDate = new Date(targetYear, 0, 1);
      groupFormat = { $week: '$createdAt' };
    } else if (period === 'yearly') {
      startDate = new Date(2020, 0, 1);
      groupFormat = { $year: '$createdAt' };
    } else {
      startDate = new Date(targetYear, 0, 1);
      groupFormat = { $month: '$createdAt' };
    }

    const data = await Payment.aggregate([
      { $match: { status: PAYMENT_STATUS.SUCCESS, createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: { period: groupFormat, type: '$type' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.period': 1 } },
    ]);

    const subscriptionRevenue = await Payment.aggregate([
      { $match: { status: PAYMENT_STATUS.SUCCESS, type: 'subscription' } },
      { $lookup: { from: 'subscriptions', localField: 'subscription', foreignField: '_id', as: 'sub' } },
      { $unwind: { path: '$sub', preserveNullAndEmptyArrays: true } },
      { $group: { _id: '$sub.plan', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);

    return { timeSeries: data, subscriptionBreakdown: subscriptionRevenue };
  }

  // FIX C-1: All ObjectId conversions now use `new` via toObjectId()
  // FIX M-2: vendorId is correctly cast before aggregation
  async getVendorAnalytics({ vendorId, period = 30 }) {
    const since = new Date();
    since.setDate(since.getDate() - parseInt(period));
    const vendorOid = toObjectId(vendorId);

    const [leadsOverTime, appointmentsByStatus, revenueData, topServices] = await Promise.all([
      Lead.aggregate([
        { $match: { vendor: vendorOid, createdAt: { $gte: since } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Appointment.aggregate([
        { $match: { vendor: vendorOid } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      // FIX L-7: For subscription revenue, paidBy=vendor is correct.
      // Consultation payments are made by users (paidBy=user) linked via appointment.vendor.
      // We use $facet to capture both streams accurately.
      Payment.aggregate([
        {
          $facet: {
            // Subscription payments the vendor made
            subscriptionRevenue: [
              { $match: { paidBy: vendorOid, status: PAYMENT_STATUS.SUCCESS, createdAt: { $gte: since } } },
              { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, total: { $sum: '$amount' } } },
              { $sort: { _id: 1 } },
            ],
            // Consultation payments from users for this vendor's appointments
            consultationRevenue: [
              {
                $lookup: {
                  from: 'appointments',
                  localField: 'appointment',
                  foreignField: '_id',
                  as: 'appt',
                },
              },
              { $unwind: { path: '$appt', preserveNullAndEmptyArrays: false } },
              {
                $match: {
                  'appt.vendor': vendorOid,
                  status: PAYMENT_STATUS.SUCCESS,
                  createdAt: { $gte: since },
                },
              },
              { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, total: { $sum: '$amount' } } },
              { $sort: { _id: 1 } },
            ],
          },
        },
      ]),
      Appointment.aggregate([
        { $match: { vendor: vendorOid, status: APPOINTMENT_STATUS.COMPLETED } },
        { $group: { _id: '$service.name', count: { $sum: 1 }, revenue: { $sum: '$service.price' } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
    ]);

    return {
      leadsOverTime,
      appointmentsByStatus,
      revenueOverTime: revenueData[0] || { subscriptionRevenue: [], consultationRevenue: [] },
      topServices,
    };
  }

  async getUserGrowth({ period = 12 }) {
    const months = parseInt(period);
    const since = new Date();
    since.setMonth(since.getMonth() - months);

    const [userGrowth, vendorGrowth] = await Promise.all([
      User.aggregate([
        { $match: { createdAt: { $gte: since } } },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Vendor.aggregate([
        { $match: { createdAt: { $gte: since } } },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
    ]);

    return { userGrowth, vendorGrowth };
  }

  async getLeadFunnel() {
    const [funnel, categoryBreakdown] = await Promise.all([
      Lead.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Lead.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);
    return { funnel, categoryBreakdown };
  }

  async getTopVendors({ limit = 10, sortBy = 'leads' }) {
    const sortField = sortBy === 'revenue' ? 'totalRevenue'
      : sortBy === 'rating' ? 'averageRating'
      : 'totalLeads';

    return Vendor.find({ status: VENDOR_STATUS.APPROVED })
      .sort({ [sortField]: -1 })
      .limit(parseInt(limit))
      .select('clinicName doctorName category totalLeads totalAppointments totalRevenue averageRating totalReviews subscriptionPlan')
      .lean();
  }

  async getAppointmentStats() {
    const [byStatus, byCategory] = await Promise.all([
      Appointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Appointment.aggregate([
        {
          $lookup: {
            from: 'vendors',
            localField: 'vendor',
            foreignField: '_id',
            as: 'vendorData',
          },
        },
        { $unwind: '$vendorData' },
        { $group: { _id: '$vendorData.category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);
    return { byStatus, byCategory };
  }
}

module.exports = new AnalyticsService();
