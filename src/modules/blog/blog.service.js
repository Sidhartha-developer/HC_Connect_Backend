const Blog = require('./blog.model');
const { parsePagination, parseSort } = require('../../utils/pagination');
const { uploadToCloudinary, deleteFromCloudinary } = require('../../utils/uploadHelper');
const { escapeRegex } = require('../../utils/helpers');
const AppError = require('../../utils/AppError');
const MESSAGES = require('../../constants/messages');
const { BLOG_STATUS } = require('../../constants/enums');
const { CLOUDINARY_FOLDERS } = require('../../constants/app');

const SORT_WHITELIST = { createdAt: 1, publishedAt: 1, views: 1, title: 1 };

class BlogService {
  async createBlog(data, authorId) {
    const blog = await Blog.create({ ...data, author: authorId });
    return blog;
  }

  async updateBlog(blogId, data) {
    const blog = await Blog.findByIdAndUpdate(blogId, { $set: data }, { new: true, runValidators: true, context: 'query' });
    if (!blog) throw AppError.notFound(MESSAGES.BLOG_NOT_FOUND);
    return blog;
  }

  async publishBlog(blogId) {
    const blog = await Blog.findByIdAndUpdate(
      blogId,
      { $set: { status: BLOG_STATUS.PUBLISHED, publishedAt: new Date() } },
      { new: true, runValidators: true }
    );
    if (!blog) throw AppError.notFound(MESSAGES.BLOG_NOT_FOUND);
    return blog;
  }

  async deleteBlog(blogId) {
    const blog = await Blog.findByIdAndDelete(blogId);
    if (!blog) throw AppError.notFound(MESSAGES.BLOG_NOT_FOUND);
    if (blog.coverImage?.publicId) await deleteFromCloudinary(blog.coverImage.publicId);
    return { message: MESSAGES.BLOG_DELETED };
  }

  async uploadCoverImage(blogId, file) {
    const blog = await Blog.findById(blogId);
    if (!blog) throw AppError.notFound(MESSAGES.BLOG_NOT_FOUND);
    if (blog.coverImage?.publicId) await deleteFromCloudinary(blog.coverImage.publicId);

    const result = await uploadToCloudinary(file.buffer, CLOUDINARY_FOLDERS.BLOG_IMAGES, {
      mimeType: file.mimetype,
      transformation: [{ width: 1200, height: 630, crop: 'fill' }],
    });

    return Blog.findByIdAndUpdate(
      blogId,
      { $set: { coverImage: { url: result.secure_url, publicId: result.public_id } } },
      { new: true }
    );
  }

  async getPublicBlogs({ query }) {
    const { page, limit } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);
    const skip = (page - 1) * limit;
    const filter = { status: BLOG_STATUS.PUBLISHED };
    if (query.category) filter.category = new RegExp(escapeRegex(query.category), 'i');
    if (query.tag) filter.tags = query.tag.toLowerCase();
    if (query.search) filter.$text = { $search: query.search };

    const [blogs, total] = await Promise.all([
      Blog.find(filter).sort(sort).skip(skip).limit(limit)
        .select('-content').populate('author', 'fullName').lean(),
      Blog.countDocuments(filter),
    ]);
    return { blogs, total, page, limit };
  }

  async getPublicBlogBySlug(slug) {
    const blog = await Blog.findOne({ slug, status: BLOG_STATUS.PUBLISHED })
      .populate('author', 'fullName');
    if (!blog) throw AppError.notFound(MESSAGES.BLOG_NOT_FOUND);
    await Blog.findByIdAndUpdate(blog._id, { $inc: { views: 1 } });
    return blog;
  }

  async getAllBlogs({ query }) {
    const { page, limit } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);
    const skip = (page - 1) * limit;
    const filter = {};
    if (query.status) filter.status = query.status;
    if (query.category) filter.category = new RegExp(escapeRegex(query.category), 'i');
    if (query.search) filter.$text = { $search: query.search };

    const [blogs, total] = await Promise.all([
      Blog.find(filter).sort(sort).skip(skip).limit(limit)
        .populate('author', 'fullName email').lean(),
      Blog.countDocuments(filter),
    ]);
    return { blogs, total, page, limit };
  }

  async getBlogById(blogId) {
    const blog = await Blog.findById(blogId).populate('author', 'fullName email');
    if (!blog) throw AppError.notFound(MESSAGES.BLOG_NOT_FOUND);
    return blog;
  }
}

module.exports = new BlogService();
