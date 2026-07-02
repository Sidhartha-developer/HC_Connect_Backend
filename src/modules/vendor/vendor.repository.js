const Vendor = require('./vendor.model');
const { buildSearchFilter, escapeRegex } = require('../../utils/helpers');

class VendorRepository {
  async findById(id, select = '') {
    return Vendor.findById(id).select(select);
  }

  async findByEmail(email) {
    return Vendor.findOne({ email: email.toLowerCase().trim() });
  }

  async findAll({ query = {}, page = 1, limit = 10, sort = { createdAt: -1 }, select = '' } = {}) {
    const skip = (page - 1) * limit;
    const [vendors, total] = await Promise.all([
      Vendor.find(query).sort(sort).skip(skip).limit(limit).select(select).lean(),
      Vendor.countDocuments(query),
    ]);
    return { vendors, total };
  }

  async search({ search, status, category, city, minExp, maxExp, minRating, isFeatured, page, limit, sort }) {
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (city) filter['address.city'] = new RegExp(escapeRegex(city), 'i');
    if (isFeatured !== undefined) filter.isFeatured = isFeatured;
    if (minRating) filter.averageRating = { $gte: Number(minRating) };
    if (minExp !== undefined || maxExp !== undefined) {
      filter.experience = {};
      if (minExp !== undefined) filter.experience.$gte = Number(minExp);
      if (maxExp !== undefined) filter.experience.$lte = Number(maxExp);
    }
    if (search) {
      const searchFilter = buildSearchFilter(
        ['clinicName', 'doctorName', 'description'],
        search
      );
      Object.assign(filter, searchFilter);
    }
    return this.findAll({ query: filter, page, limit, sort });
  }

  async findNearby({ lng, lat, maxDistanceKm = 10, category, page, limit }) {
    const skip = (page - 1) * limit;
    const query = {
      status: 'approved',
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: maxDistanceKm * 1000,
        },
      },
    };
    if (category) query.category = category;
    const [vendors, total] = await Promise.all([
      Vendor.find(query).skip(skip).limit(limit).lean(),
      Vendor.countDocuments(query),
    ]);
    return { vendors, total };
  }

  async updateById(id, update, options = { new: true, runValidators: true }) {
    return Vendor.findByIdAndUpdate(id, update, options);
  }

  async updateRating(vendorId, newAvg, newTotal, breakdown) {
    return Vendor.findByIdAndUpdate(vendorId, {
      $set: {
        averageRating: newAvg,
        totalReviews: newTotal,
        ratingBreakdown: breakdown,
      },
    });
  }

  async getFeaturedVendors(limit = 8) {
    return Vendor.find({ isFeatured: true, status: 'approved' })
      .limit(limit)
      .select('clinicName doctorName category profileImage averageRating totalReviews address consultationFee')
      .lean();
  }

  async getTotalCount() {
    return Vendor.countDocuments();
  }

  async countByStatus(status) {
    return Vendor.countDocuments({ status });
  }

  async addGalleryItem(vendorId, item) {
    return Vendor.findByIdAndUpdate(
      vendorId,
      { $push: { gallery: item } },
      { new: true }
    );
  }

  async removeGalleryItem(vendorId, itemId) {
    return Vendor.findByIdAndUpdate(
      vendorId,
      { $pull: { gallery: { _id: itemId } } },
      { new: true }
    );
  }

  async findGalleryItem(vendorId, itemId) {
    const vendor = await Vendor.findOne(
      { _id: vendorId, 'gallery._id': itemId },
      { 'gallery.$': 1 }
    );
    return vendor?.gallery?.[0] || null;
  }

  async incrementLeadCount(vendorId) {
    return Vendor.findByIdAndUpdate(vendorId, {
      $inc: { totalLeads: 1, monthlyLeadsCount: 1 },
    });
  }

  async incrementAppointmentCount(vendorId) {
    return Vendor.findByIdAndUpdate(vendorId, { $inc: { totalAppointments: 1 } });
  }
}

module.exports = new VendorRepository();
