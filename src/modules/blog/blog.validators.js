const { joiStripHtml, joiSanitizeRichText } = require('../../utils/sanitizeHtml');
const Joi = require('joi');
const { BLOG_STATUS } = require('../../constants/enums');

const createBlogSchema = Joi.object({
  title: Joi.string().trim().min(5).max(300).required(),
  excerpt: Joi.string().trim().max(500).allow('').custom(joiStripHtml).default(''),
  content: Joi.string().min(50).custom(joiSanitizeRichText).required().messages({ 'any.required': 'Content is required.' }),
  category: Joi.string().trim().max(100).default('General'),
  tags: Joi.array().items(Joi.string().trim().lowercase().max(50)).max(20).default([]),
  status: Joi.string().valid(...Object.values(BLOG_STATUS)).default(BLOG_STATUS.DRAFT),
  seo: Joi.object({
    metaTitle: Joi.string().max(160).allow('').default(''),
    metaDescription: Joi.string().max(300).allow('').default(''),
    keywords: Joi.array().items(Joi.string()).default([]),
  }).default({}),
  readTime: Joi.number().min(1).max(120).default(5),
});

const updateBlogSchema = createBlogSchema.fork(
  ['title', 'content'], (schema) => schema.optional()
);

const blogQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  search: Joi.string().allow('').trim(),
  category: Joi.string().allow('').trim(),
  tag: Joi.string().allow('').trim(),
  status: Joi.string().valid(...Object.values(BLOG_STATUS)),
  sort: Joi.string().default('-publishedAt'),
});

module.exports = { createBlogSchema, updateBlogSchema, blogQuerySchema };
