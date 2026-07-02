const mongoose = require('mongoose');
const { BLOG_STATUS } = require('../../constants/enums');
const { slugify } = require('../../utils/helpers');

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 300 },
    // FIX H-2: slug has unique:true which already creates an index — no explicit .index() needed
    slug: { type: String, unique: true, lowercase: true },
    excerpt: { type: String, trim: true, maxlength: 500, default: '' },
    content: { type: String, required: true },
    coverImage: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
      altText: { type: String, default: '' },
    },
    category: { type: String, trim: true, default: 'General' },
    tags: [{ type: String, trim: true, lowercase: true }],
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser', required: true },
    status: { type: String, enum: Object.values(BLOG_STATUS), default: BLOG_STATUS.DRAFT },
    publishedAt: { type: Date, default: null },
    seo: {
      metaTitle: { type: String, default: '' },
      metaDescription: { type: String, default: '' },
      keywords: [{ type: String }],
    },
    views: { type: Number, default: 0 },
    readTime: { type: Number, default: 5 },
  },
  { timestamps: true }
);

// FIX H-2: No explicit index on slug — unique:true already handles it
blogSchema.index({ status: 1, publishedAt: -1 });
blogSchema.index({ category: 1 });
blogSchema.index({ tags: 1 });
blogSchema.index({ title: 'text', content: 'text', tags: 'text' });

// Auto-generate slug using title + timestamp for uniqueness (avoids race condition)
blogSchema.pre('validate', function (next) {
  if (this.isNew && !this.slug) {
    this.slug = slugify(this.title) + '-' + Date.now().toString(36);
  }
  next();
});

const Blog = mongoose.model('Blog', blogSchema);
module.exports = Blog;
