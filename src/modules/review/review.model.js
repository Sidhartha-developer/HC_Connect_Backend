// review.model.js
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', default: null },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 100, default: '' },
    comment: { type: String, trim: true, maxlength: 2000, default: '' },
    isApproved: { type: Boolean, default: true },
    vendorReply: {
      text: { type: String, default: '' },
      repliedAt: { type: Date, default: null },
    },
    isReported: { type: Boolean, default: false },
    reportReason: { type: String, default: '' },
  },
  { timestamps: true }
);

reviewSchema.index({ vendor: 1, createdAt: -1 });
reviewSchema.index({ user: 1 });
reviewSchema.index({ rating: 1 });
// One review per user per vendor
reviewSchema.index({ user: 1, vendor: 1 }, { unique: true });

const Review = mongoose.model('Review', reviewSchema);
module.exports = Review;
