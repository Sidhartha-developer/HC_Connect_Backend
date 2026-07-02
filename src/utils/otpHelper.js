const crypto = require('crypto');
const { OTP_LENGTH } = require('../constants/app');

/**
 * Generate a numeric OTP of given length
 * @param {number} length
 * @returns {string}
 */
const generateOTP = (length = OTP_LENGTH) => {
  const min = Math.pow(10, length - 1);
  const max = Math.pow(10, length) - 1;
  // Use crypto for secure random number
  const randomBytes = crypto.randomBytes(4);
  const randomNum = randomBytes.readUInt32BE(0);
  return String(min + (randomNum % (max - min + 1)));
};

/**
 * Get OTP expiry date
 * @param {number} minutes
 * @returns {Date}
 */
const getOTPExpiry = (minutes = 10) => {
  const expiry = new Date();
  expiry.setMinutes(expiry.getMinutes() + minutes);
  return expiry;
};

/**
 * Check if OTP is expired
 * @param {Date} expiresAt
 * @returns {boolean}
 */
const isOTPExpired = (expiresAt) => {
  return new Date() > new Date(expiresAt);
};

module.exports = { generateOTP, getOTPExpiry, isOTPExpired };
