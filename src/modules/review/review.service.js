const mongoose = require('mongoose');
const Review = require('./review.model');
const vendorRepo = require('../vendor/vendor.repository');
const { parsePagination, parseSort } = require('../../utils/pagination');
const AppError = require('../../utils/AppError');
const MESSAGES = require('../../constants/messages');

const SORT_WHITELIST = { createdAt: 1, rating: 1 };

async function recalculateVendorRating(vendorId) {
  // FIX M-1: Cast to ObjectId — aggregation $match requires ObjectId, not string
  const vendorOid = vendorId instanceof mongoose.Types.ObjectId
    ? vendorId
    : new mongoose.Types.ObjectId(String(vendorId));

  const stats = await Review.aggregate([
    { $match: { vendor: vendorOid, isApproved: true } },
    {
      $group: {
        _id: '$vendor',
        avgRating: { $avg: '$rating' },
        total: { $sum: 1 },
        // FIX H-5: Use named keys matching the updated vendor schema
        r1: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } },
        r2: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
        r3: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
        r4: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
        r5: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
      },
    },
  ]);

  if (stats.length > 0) {
    const s = stats[0];
    await vendorRepo.updateRating(
      vendorId,
      Math.round(s.avgRating * 10) / 10,
      s.total,
      { r1: s.r1, r2: s.r2, r3: s.r3, r4: s.r4, r5: s.r5 }
    );
  } else {
    await vendorRepo.updateRating(vendorId, 0, 0, { r1: 0, r2: 0, r3: 0, r4: 0, r5: 0 });
  }
}

class ReviewService {
  async createReview({ userId, vendorId, appointmentId, rating, title, comment }) {
    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor || vendor.status !== 'approved') throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);

    const existing = await Review.findOne({ user: userId, vendor: vendorId });
    if (existing) throw AppError.conflict(MESSAGES.REVIEW_ALREADY_EXISTS);

    const review = await Review.create({
      user: userId, vendor: vendorId,
      appointment: appointmentId || null,
      rating, title, comment,
    });

    await recalculateVendorRating(review.vendor);
    return review;
  }

  async getVendorReviews({ vendorId, query }) {
    const { page, limit } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);
    const skip = (page - 1) * limit;
    const filter = { vendor: vendorId, isApproved: true };
    if (query.minRating) filter.rating = { $gte: Number(query.minRating) };

    const [reviews, total] = await Promise.all([
      Review.find(filter).sort(sort).skip(skip).limit(limit)
        .populate('user', 'fullName avatar').lean(),
      Review.countDocuments(filter),
    ]);
    return { reviews, total, page, limit };
  }

  async deleteReview(reviewId, userId, userRole) {
    const review = await Review.findById(reviewId);
    if (!review) throw AppError.notFound(MESSAGES.REVIEW_NOT_FOUND);

    const isAdmin = ['admin', 'super_admin', 'manager'].includes(userRole);
    if (!isAdmin && review.user.toString() !== userId) {
      throw AppError.forbidden(MESSAGES.AUTH_FORBIDDEN);
    }

    const vendorId = review.vendor;
    await Review.findByIdAndDelete(reviewId);
    await recalculateVendorRating(vendorId);
    return { message: MESSAGES.REVIEW_DELETED };
  }

  async addVendorReply(reviewId, text, vendorId) {
    const review = await Review.findById(reviewId);
    if (!review) throw AppError.notFound(MESSAGES.REVIEW_NOT_FOUND);
    if (review.vendor.toString() !== vendorId) throw AppError.forbidden(MESSAGES.AUTH_FORBIDDEN);

    review.vendorReply = { text, repliedAt: new Date() };
    await review.save();
    return review;
  }

  async getAllReviews({ query }) {
    const { page, limit } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);
    const skip = (page - 1) * limit;
    const filter = {};
    if (query.vendorId) filter.vendor = query.vendorId;
    if (query.userId) filter.user = query.userId;
    if (query.minRating) filter.rating = { $gte: Number(query.minRating) };

    const [reviews, total] = await Promise.all([
      Review.find(filter).sort(sort).skip(skip).limit(limit)
        .populate('user', 'fullName email').populate('vendor', 'clinicName').lean(),
      Review.countDocuments(filter),
    ]);
    return { reviews, total, page, limit };
  }

  async toggleApproval(reviewId) {
    const review = await Review.findById(reviewId);
    if (!review) throw AppError.notFound(MESSAGES.REVIEW_NOT_FOUND);
    review.isApproved = !review.isApproved;
    await review.save();
    await recalculateVendorRating(review.vendor);
    return review;
  }
}

module.exports = new ReviewService();
