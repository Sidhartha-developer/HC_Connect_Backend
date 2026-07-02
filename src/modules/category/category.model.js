const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required.'],
      unique: true,
      trim: true,
      maxlength: [100, 'Category name cannot exceed 100 characters.'],
    },
    slug: { type: String, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '', maxlength: 500 },
    icon: { type: String, default: '' },
    image: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    vendorCount: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser', default: null },
  },
  { timestamps: true }
);

categorySchema.index({ isActive: 1, sortOrder: 1 });
categorySchema.index({ name: 'text' });

categorySchema.pre('validate', function (next) {
  if (this.isNew && !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .trim()
      .replace(/[\s,&]/g, '-')
      .replace(/-+/g, '-');
  }
  next();
});

const Category = mongoose.model('Category', categorySchema);
module.exports = Category;
