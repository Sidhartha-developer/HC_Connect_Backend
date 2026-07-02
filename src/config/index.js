require('dotenv').config();

// ─── Required env vars — fail fast at startup ──────────────
const REQUIRED_VARS = [
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'MONGO_URI',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'SMTP_USER',
  'SMTP_PASS',
  'SUPER_ADMIN_EMAIL',
  'SUPER_ADMIN_PASSWORD',
  'RAZORPAY_KEY_ID',
  'RAZORPAY_KEY_SECRET',
];

const missing = REQUIRED_VARS.filter((k) => !process.env[k]);
if (missing.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missing.join(', ')}\n` +
    `Check your .env file against .env.example`
  );
}

// ─── Minimum secret lengths ────────────────────────────────
if ((process.env.JWT_ACCESS_SECRET || '').length < 32) {
  throw new Error('JWT_ACCESS_SECRET must be at least 32 characters.');
}
if ((process.env.JWT_REFRESH_SECRET || '').length < 32) {
  throw new Error('JWT_REFRESH_SECRET must be at least 32 characters.');
}

const parseMs = (key, fallback, min, max) => {
  const value = parseInt(process.env[key], 10);
  if (Number.isNaN(value)) return fallback;
  return Math.min(max, Math.max(min, value));
};

const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  // Comma-separated list of allowed CORS origins
  clientUrls: (process.env.CLIENT_URLS || process.env.CLIENT_URL || 'http://localhost:3000')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean),

  mongo: {
    uri: process.env.MONGO_URI,
  },

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES || '7d',
  },

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },

  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    fromName: process.env.EMAIL_FROM_NAME || 'HC Connect',
    fromAddress: process.env.EMAIL_FROM_ADDRESS || 'noreply@hcconnect.com',
  },

  sms: {
    apiKey: process.env.SMS_API_KEY || '',
    senderId: process.env.SMS_SENDER_ID || 'HCCON',
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
  },

  otp: {
    expiresMinutes: parseInt(process.env.OTP_EXPIRES_MINUTES, 10) || 10,
  },

  payment: {
    razorpayKeyId: process.env.RAZORPAY_KEY_ID,
    razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET,
  },

  admin: {
    email: process.env.SUPER_ADMIN_EMAIL,
    password: process.env.SUPER_ADMIN_PASSWORD,
  },

  server: {
    requestTimeoutMs: parseMs('REQUEST_TIMEOUT_MS', 30000, 5000, 120000),
    headersTimeoutMs: parseMs('HEADERS_TIMEOUT_MS', 35000, 5000, 125000),
    keepAliveTimeoutMs: parseMs('KEEP_ALIVE_TIMEOUT_MS', 5000, 1000, 60000),
    shutdownTimeoutMs: parseMs('SHUTDOWN_TIMEOUT_MS', 10000, 1000, 30000),
  },
};

module.exports = config;
