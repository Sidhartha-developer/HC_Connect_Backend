const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const AppError = require('./AppError');
const { ALLOWED_IMAGE_TYPES, ALLOWED_DOC_TYPES, MAX_IMAGE_SIZE, MAX_DOC_SIZE } = require('../constants/app');
const HTTP = require('../constants/httpStatus');

// ─── Multer in-memory storage ──────────────────────────────
const storage = multer.memoryStorage();

const imageFilter = (req, file, cb) => {
  if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError('Only JPEG, PNG, and WebP images are allowed.', HTTP.BAD_REQUEST), false);
  }
};

const docFilter = (req, file, cb) => {
  if (ALLOWED_DOC_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError('Only PDF and image files are allowed.', HTTP.BAD_REQUEST), false);
  }
};

const hasMagicBytes = (buffer, mimetype) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return false;
  const hex = buffer.subarray(0, 12).toString('hex');

  if (['image/jpeg', 'image/jpg'].includes(mimetype)) return hex.startsWith('ffd8ff');
  if (mimetype === 'image/png') return hex.startsWith('89504e470d0a1a0a');
  if (mimetype === 'image/webp') {
    return buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  if (mimetype === 'application/pdf') return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  return false;
};

const validateUploadedFile = (file, allowedTypes) => {
  if (!file) throw AppError.badRequest('No file uploaded.');
  if (!allowedTypes.includes(file.mimetype)) {
    throw AppError.badRequest('Unsupported file type.');
  }
  if (!hasMagicBytes(file.buffer, file.mimetype)) {
    throw AppError.badRequest('File content does not match the declared file type.');
  }
};

const uploadImage = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: MAX_IMAGE_SIZE },
});

const uploadDocument = multer({
  storage,
  fileFilter: docFilter,
  limits: { fileSize: MAX_DOC_SIZE },
});

// ─── Cloudinary upload from buffer ────────────────────────
/**
 * Upload a buffer to Cloudinary
 * @param {Buffer} buffer
 * @param {string} folder
 * @param {object} options
 * @returns {Promise<object>} cloudinary upload result
 */
const uploadToCloudinary = (buffer, folder, options = {}) => {
  if (options.mimeType) {
    const allowedTypes = options.allowedTypes || [...ALLOWED_IMAGE_TYPES, ...ALLOWED_DOC_TYPES];
    validateUploadedFile({ buffer, mimetype: options.mimeType }, allowedTypes);
  }
  const { mimeType, allowedTypes, ...cloudinaryOptions } = options;
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'auto', quality: 'auto:good', fetch_format: 'auto', ...cloudinaryOptions },
      (error, result) => {
        if (error) {
          // FIX L-6: Distinguish service unavailable from other errors
          const HTTP = require('../constants/httpStatus');
          const isUnavailable = error.http_code >= 500 || error.message?.includes('timeout');
          const status = isUnavailable ? HTTP.SERVICE_UNAVAILABLE : HTTP.BAD_REQUEST;
          const msg = isUnavailable
            ? 'Image upload service is temporarily unavailable. Please try again later.'
            : `Image upload failed: ${error.message}`;
          return reject(new AppError(msg, status));
        }
        resolve(result);
      }
    );
    uploadStream.end(buffer);
  });
};

/**
 * Delete a Cloudinary resource by public_id
 * @param {string} publicId
 * @param {string} resourceType
 */
const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (err) {
    // Non-critical – log and continue
    const logger = require('./logger');
    logger.error(`Cloudinary delete failed for ${publicId}: ${err.message}`);
  }
};

module.exports = {
  uploadImage,
  uploadDocument,
  validateUploadedFile,
  uploadToCloudinary,
  deleteFromCloudinary,
};
