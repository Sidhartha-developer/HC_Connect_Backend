const Subscription = require('./subscription.model');
const vendorRepo = require('../vendor/vendor.repository');
const { parsePagination, parseSort } = require('../../utils/pagination');
const AppError = require('../../utils/AppError');
const MESSAGES = require('../../constants/messages');
const { SUBSCRIPTION_PLANS, SUBSCRIPTION_STATUS } = require('../../constants/enums');

// ─── Plan config ───────────────────────────────────────────
const PLAN_CONFIG = {
  [SUBSCRIPTION_PLANS.BASIC]: {
    monthly: 999,
    quarterly: 2699,
    yearly: 9999,
    features: {
      leadLimit: 20,
      profileVisibility: true,
      featuredPlacement: false,
      marketingVisibility: false,
      prioritySupport: false,
      analyticsAccess: false,
      maxGalleryImages: 5,
    },
  },
  [SUBSCRIPTION_PLANS.STANDARD]: {
    monthly: 2499,
    quarterly: 6499,
    yearly: 22999,
    features: {
      leadLimit: 50,
      profileVisibility: true,
      featuredPlacement: false,
      marketingVisibility: true,
      prioritySupport: false,
      analyticsAccess: true,
      maxGalleryImages: 15,
    },
  },
  [SUBSCRIPTION_PLANS.PREMIUM]: {
    monthly: 4999,
    quarterly: 12999,
    yearly: 44999,
    features: {
      leadLimit: 999999,
      profileVisibility: true,
      featuredPlacement: true,
      marketingVisibility: true,
      prioritySupport: true,
      analyticsAccess: true,
      maxGalleryImages: 20,
    },
  },
};

const BILLING_DAYS = { monthly: 30, quarterly: 90, yearly: 365 };

const SORT_WHITELIST = { createdAt: 1, endDate: 1, plan: 1 };

class SubscriptionService {
  async createSubscription({ vendorId, plan, billingCycle, autoRenew, paymentId }) {
    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor) throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);

    // Cancel existing active subscription
    const existing = await Subscription.findOne({ vendor: vendorId, status: SUBSCRIPTION_STATUS.ACTIVE });
    if (existing) {
      existing.status = SUBSCRIPTION_STATUS.CANCELLED;
      existing.cancelledAt = new Date();
      existing.cancelReason = 'Upgraded/replaced by new subscription';
      await existing.save();
    }

    const planConf = PLAN_CONFIG[plan];
    const price = planConf[billingCycle];
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + BILLING_DAYS[billingCycle]);

    const subscription = await Subscription.create({
      vendor: vendorId,
      plan,
      billingCycle,
      autoRenew,
      price,
      features: planConf.features,
      startDate,
      endDate,
      payment: paymentId || null,
    });

    // Update vendor's current subscription
    await vendorRepo.updateById(vendorId, {
      $set: {
        currentSubscription: subscription._id,
        subscriptionPlan: plan,
        status: 'approved', // ensure active if was pending
      },
    });

    return subscription;
  }

  async getMySubscription(vendorId) {
    const subscription = await Subscription.findOne({
      vendor: vendorId,
      status: SUBSCRIPTION_STATUS.ACTIVE,
    }).populate('payment', 'amount status createdAt');

    if (!subscription) throw AppError.notFound(MESSAGES.SUBSCRIPTION_NOT_FOUND);
    return subscription;
  }

  async getSubscriptionHistory(vendorId, query) {
    const { page, limit } = parsePagination(query);
    const skip = (page - 1) * limit;
    const [subscriptions, total] = await Promise.all([
      Subscription.find({ vendor: vendorId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('payment', 'amount status')
        .lean(),
      Subscription.countDocuments({ vendor: vendorId }),
    ]);
    return { subscriptions, total, page, limit };
  }

  async cancelSubscription(vendorId) {
    const sub = await Subscription.findOne({ vendor: vendorId, status: SUBSCRIPTION_STATUS.ACTIVE });
    if (!sub) throw AppError.notFound(MESSAGES.SUBSCRIPTION_NOT_FOUND);

    sub.status = SUBSCRIPTION_STATUS.CANCELLED;
    sub.cancelledAt = new Date();
    sub.cancelReason = 'Cancelled by vendor';
    await sub.save();

    await vendorRepo.updateById(vendorId, {
      $set: { currentSubscription: null, subscriptionPlan: SUBSCRIPTION_PLANS.BASIC },
    });

    return { message: MESSAGES.SUBSCRIPTION_CANCELLED };
  }

  async getAllSubscriptions({ query }) {
    const { page, limit } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);
    const skip = (page - 1) * limit;
    const filter = {};
    if (query.status) filter.status = query.status;
    if (query.plan) filter.plan = query.plan;

    const [subscriptions, total] = await Promise.all([
      Subscription.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('vendor', 'clinicName doctorName email')
        .populate('payment', 'amount status')
        .lean(),
      Subscription.countDocuments(filter),
    ]);
    return { subscriptions, total, page, limit };
  }

  async getPlanPricing() {
    return Object.entries(PLAN_CONFIG).map(([plan, conf]) => ({
      plan,
      pricing: {
        monthly: conf.monthly,
        quarterly: conf.quarterly,
        yearly: conf.yearly,
      },
      features: conf.features,
    }));
  }

  /** Called by cron job to expire subscriptions */
  async expireSubscriptions() {
    const expired = await Subscription.updateMany(
      { status: SUBSCRIPTION_STATUS.ACTIVE, endDate: { $lt: new Date() } },
      { $set: { status: SUBSCRIPTION_STATUS.EXPIRED } }
    );
    return expired.modifiedCount;
  }
}

module.exports = new SubscriptionService();
