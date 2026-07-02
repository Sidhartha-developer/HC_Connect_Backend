module.exports = {
  // Pagination
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,

  // OTP
  OTP_LENGTH: 6,

  // Bcrypt
  SALT_ROUNDS: 12,

  // Token
  REFRESH_TOKEN_COOKIE: 'hc_refresh_token',
  COOKIE_MAX_AGE: 7 * 24 * 60 * 60 * 1000, // 7 days in ms

  // Cloudinary folders
  CLOUDINARY_FOLDERS: {
    VENDOR_GALLERY: 'hc_connect/vendor_gallery',
    VENDOR_DOCUMENTS: 'hc_connect/vendor_documents',
    USER_AVATARS: 'hc_connect/user_avatars',
    BLOG_IMAGES: 'hc_connect/blog_images',
    CLINIC_IMAGES: 'hc_connect/clinic_images',
  },

  // File size limits (bytes)
  MAX_IMAGE_SIZE: 5 * 1024 * 1024,   // 5 MB
  MAX_DOC_SIZE: 10 * 1024 * 1024,    // 10 MB

  // Allowed mime types
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  ALLOWED_DOC_TYPES: ['application/pdf', 'image/jpeg', 'image/png'],

  // Subscription limits
  SUBSCRIPTION_LEAD_LIMITS: {
    basic: 20,
    standard: 50,
    premium: Infinity,
  },

  // Review rating bounds
  MIN_RATING: 1,
  MAX_RATING: 5,
};
