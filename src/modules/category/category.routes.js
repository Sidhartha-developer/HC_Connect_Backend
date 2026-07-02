const express = require('express');
const router = express.Router();
const Category = require('./category.model');
const { authenticate, authorize } = require('../../middlewares/authenticate');
const validate = require('../../middlewares/validate');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse } = require('../../utils/apiResponse');
const AppError = require('../../utils/AppError');
const Joi = require('joi');
const { ROLES } = require('../../constants/enums');

const adminRoles = [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER];

const categorySchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  description: Joi.string().allow('').max(500).default(''),
  icon: Joi.string().allow('').default(''),
  isActive: Joi.boolean().default(true),
  sortOrder: Joi.number().integer().default(0),
});

/** GET /api/categories — public */
router.get('/', asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true })
    .sort({ sortOrder: 1, name: 1 })
    .select('-createdBy')
    .lean();
  return ApiResponse.success(res, 'Categories fetched.', { categories });
}));

/** GET /api/categories/:id */
router.get('/:id', asyncHandler(async (req, res) => {
  const cat = await Category.findById(req.params.id).lean();
  if (!cat) throw AppError.notFound('Category not found.');
  return ApiResponse.success(res, 'Category fetched.', { category: cat });
}));

/** POST /api/categories — admin */
router.post('/', authenticate, authorize(...adminRoles), validate(categorySchema),
  asyncHandler(async (req, res) => {
    const cat = await Category.create({ ...req.body, createdBy: req.user._id });
    return ApiResponse.created(res, 'Category created.', { category: cat });
  }));

/** PUT /api/categories/:id — admin */
router.put('/:id', authenticate, authorize(...adminRoles), validate(categorySchema),
  asyncHandler(async (req, res) => {
    const cat = await Category.findByIdAndUpdate(
      req.params.id, { $set: req.body }, { new: true, runValidators: true, context: 'query' }
    );
    if (!cat) throw AppError.notFound('Category not found.');
    return ApiResponse.success(res, 'Category updated.', { category: cat });
  }));

/** DELETE /api/categories/:id — admin */
router.delete('/:id', authenticate, authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    const cat = await Category.findByIdAndDelete(req.params.id);
    if (!cat) throw AppError.notFound('Category not found.');
    return ApiResponse.success(res, 'Category deleted.');
  }));

module.exports = router;
