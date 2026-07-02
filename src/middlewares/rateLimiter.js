const rateLimit = require('express-rate-limit');
const config = require('../config');
const { ApiResponse } = require('../utils/apiResponse');
const HTTP = require('../constants/httpStatus');

const limiterHandler = (req, res) => {
  return ApiResponse.error(
    res,
    'Too many requests. Please try again later.',
    HTTP.TOO_MANY_REQUESTS
  );
};

// General API limiter
const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  handler: limiterHandler,
});

// Strict limiter for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: limiterHandler,
  skipSuccessfulRequests: false,
});

// OTP limiter – very tight
const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: limiterHandler,
});

module.exports = { apiLimiter, authLimiter, otpLimiter };
