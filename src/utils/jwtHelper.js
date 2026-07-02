const jwt = require('jsonwebtoken');
const config = require('../config');
const AppError = require('./AppError');
const MESSAGES = require('../constants/messages');

// FIX C-3: Pin algorithm to HS256 everywhere — prevents 'none' algorithm attack
const JWT_ALGORITHM = 'HS256';

const JWT_SIGN_OPTIONS = {
  algorithm: JWT_ALGORITHM,
  issuer: 'hc-connect',
  audience: 'hc-connect-client',
};

const JWT_VERIFY_OPTIONS = {
  algorithms: [JWT_ALGORITHM], // explicit whitelist — rejects 'none' and any other alg
  issuer: 'hc-connect',
  audience: 'hc-connect-client',
};

const signAccessToken = (payload) =>
  jwt.sign(payload, config.jwt.accessSecret, {
    ...JWT_SIGN_OPTIONS,
    expiresIn: config.jwt.accessExpiresIn,
  });

const signRefreshToken = (payload) =>
  jwt.sign(payload, config.jwt.refreshSecret, {
    ...JWT_SIGN_OPTIONS,
    expiresIn: config.jwt.refreshExpiresIn,
  });

const verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, config.jwt.accessSecret, JWT_VERIFY_OPTIONS);
  } catch (err) {
    if (err.name === 'TokenExpiredError') throw AppError.unauthorized('Access token expired.');
    throw AppError.unauthorized(MESSAGES.AUTH_TOKEN_INVALID);
  }
};

const verifyRefreshToken = (token) => {
  try {
    return jwt.verify(token, config.jwt.refreshSecret, JWT_VERIFY_OPTIONS);
  } catch (err) {
    throw AppError.unauthorized(MESSAGES.AUTH_TOKEN_INVALID);
  }
};

const generateTokenPair = (entity) => {
  const payload = { id: entity._id.toString(), role: entity.role };
  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
};

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  generateTokenPair,
};
