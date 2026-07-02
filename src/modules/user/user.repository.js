const User = require('./user.model');
const { parsePagination, parseSort } = require('../../utils/pagination');
const { buildSearchFilter } = require('../../utils/helpers');

class UserRepository {
  async findById(id, select = '') {
    return User.findById(id).select(select);
  }

  async findByEmail(email) {
    return User.findOne({ email: email.toLowerCase().trim() });
  }

  async findAll({ query = {}, page = 1, limit = 10, sort = { createdAt: -1 } } = {}) {
    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      // FIX M-10: Exclude savedVendors (can be large array) and loginCount from list queries
      User.find(query).sort(sort).skip(skip).limit(limit)
        .select('-savedVendors -loginCount').lean(),
      User.countDocuments(query),
    ]);
    return { users, total };
  }

  async search({ search, status, page, limit, sort }) {
    const filter = {};
    if (status) filter.status = status;
    if (search) {
      const searchFilter = buildSearchFilter(['fullName', 'email', 'mobile'], search);
      Object.assign(filter, searchFilter);
    }
    return this.findAll({ query: filter, page, limit, sort });
  }

  async updateById(id, update, options = { new: true, runValidators: true }) {
    return User.findByIdAndUpdate(id, update, options);
  }

  async deleteById(id) {
    return User.findByIdAndDelete(id);
  }

  async countByStatus(status) {
    return User.countDocuments({ status });
  }

  async getTotalCount() {
    return User.countDocuments();
  }

  async addSavedVendor(userId, vendorId) {
    return User.findByIdAndUpdate(
      userId,
      { $addToSet: { savedVendors: vendorId } },
      { new: true }
    ).populate('savedVendors', 'clinicName doctorName category profileImage averageRating address');
  }

  async removeSavedVendor(userId, vendorId) {
    return User.findByIdAndUpdate(
      userId,
      { $pull: { savedVendors: vendorId } },
      { new: true }
    ).populate('savedVendors', 'clinicName doctorName category profileImage averageRating address');
  }

  async getSavedVendors(userId) {
    return User.findById(userId)
      .populate('savedVendors', 'clinicName doctorName category profileImage averageRating address city')
      .select('savedVendors');
  }
}

module.exports = new UserRepository();
