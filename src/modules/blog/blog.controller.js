// blog.controller.js
const blogService = require('./blog.service');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse, paginationMeta } = require('../../utils/apiResponse');
const AppError = require('../../utils/AppError');
const MESSAGES = require('../../constants/messages');

const getPublicBlogs = asyncHandler(async (req, res) => {
  const { blogs, total, page, limit } = await blogService.getPublicBlogs({ query: req.query });
  return ApiResponse.success(res, MESSAGES.BLOGS_FETCHED, { blogs }, 200, paginationMeta({ total, page, limit }));
});

const getPublicBlogBySlug = asyncHandler(async (req, res) => {
  const blog = await blogService.getPublicBlogBySlug(req.params.slug);
  return ApiResponse.success(res, MESSAGES.BLOG_FETCHED, { blog });
});

const createBlog = asyncHandler(async (req, res) => {
  const blog = await blogService.createBlog(req.body, req.user._id);
  return ApiResponse.created(res, MESSAGES.BLOG_CREATED, { blog });
});

const updateBlog = asyncHandler(async (req, res) => {
  const blog = await blogService.updateBlog(req.params.id, req.body);
  return ApiResponse.success(res, MESSAGES.BLOG_UPDATED, { blog });
});

const publishBlog = asyncHandler(async (req, res) => {
  const blog = await blogService.publishBlog(req.params.id);
  return ApiResponse.success(res, MESSAGES.BLOG_PUBLISHED, { blog });
});

const deleteBlog = asyncHandler(async (req, res) => {
  const result = await blogService.deleteBlog(req.params.id);
  return ApiResponse.success(res, result.message);
});

const uploadCoverImage = asyncHandler(async (req, res) => {
  if (!req.file) throw AppError.badRequest('No file uploaded.');
  const blog = await blogService.uploadCoverImage(req.params.id, req.file);
  return ApiResponse.success(res, MESSAGES.UPLOAD_SUCCESS, { coverImage: blog.coverImage });
});

const getAllBlogs = asyncHandler(async (req, res) => {
  const { blogs, total, page, limit } = await blogService.getAllBlogs({ query: req.query });
  return ApiResponse.success(res, MESSAGES.BLOGS_FETCHED, { blogs }, 200, paginationMeta({ total, page, limit }));
});

const getBlogById = asyncHandler(async (req, res) => {
  const blog = await blogService.getBlogById(req.params.id);
  return ApiResponse.success(res, MESSAGES.BLOG_FETCHED, { blog });
});

module.exports = {
  getPublicBlogs, getPublicBlogBySlug, createBlog, updateBlog,
  publishBlog, deleteBlog, uploadCoverImage, getAllBlogs, getBlogById,
};
