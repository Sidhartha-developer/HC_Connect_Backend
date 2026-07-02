const express = require('express');
const router = express.Router();
const ctrl = require('./blog.controller');
const { authenticate, authorize } = require('../../middlewares/authenticate');
const validate = require('../../middlewares/validate');
const { uploadImage } = require('../../utils/uploadHelper');
const { ROLES } = require('../../constants/enums');
const { createBlogSchema, updateBlogSchema, blogQuerySchema } = require('./blog.validators');

const adminRoles = [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER];
const blogAdminRoles = [...adminRoles, ROLES.SALES];

// ─── Public routes (static before dynamic) ────────────────
router.get('/public', validate(blogQuerySchema, 'query'), ctrl.getPublicBlogs);
router.get('/public/:slug', ctrl.getPublicBlogBySlug);

// ─── Admin list / create (static before /:id) ─────────────
router.get('/', authenticate, authorize(...blogAdminRoles), validate(blogQuerySchema, 'query'), ctrl.getAllBlogs);
router.post('/', authenticate, authorize(...adminRoles), validate(createBlogSchema), ctrl.createBlog);

// ─── Dynamic /:id operations — after all static routes ────
router.get('/:id', authenticate, authorize(...blogAdminRoles), ctrl.getBlogById);
router.put('/:id', authenticate, authorize(...adminRoles), validate(updateBlogSchema), ctrl.updateBlog);
router.patch('/:id/publish', authenticate, authorize(...adminRoles), ctrl.publishBlog);
router.delete('/:id', authenticate, authorize(...adminRoles), ctrl.deleteBlog);
router.post('/:id/cover-image', authenticate, authorize(...adminRoles), uploadImage.single('image'), ctrl.uploadCoverImage);

module.exports = router;
