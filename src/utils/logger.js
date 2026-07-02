const { createLogger, format, transports } = require('winston');
const path = require('path');

const { combine, timestamp, printf, colorize, errors, json } = format;

const SENSITIVE_KEYS = new Set([
  'password',
  'confirmPassword',
  'currentPassword',
  'newPassword',
  'token',
  'accessToken',
  'refreshToken',
  'authorization',
  'cookie',
  'secret',
  'apiKey',
  'apiSecret',
  'gatewaySignature',
  'gatewayResponse',
  'smtpPass',
]);

const redact = (value, depth = 0) => {
  if (depth > 6) return '[DepthLimit]';
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));
  if (!value || typeof value !== 'object') return value;

  return Object.entries(value).reduce((acc, [key, val]) => {
    const normalized = key.toLowerCase();
    const isSensitive = SENSITIVE_KEYS.has(key) ||
      SENSITIVE_KEYS.has(normalized) ||
      normalized.includes('password') ||
      normalized.includes('secret') ||
      normalized.includes('token');
    acc[key] = isSensitive ? '[REDACTED]' : redact(val, depth + 1);
    return acc;
  }, {});
};

const redactFormat = format((info) => redact(info))();

const devFormat = combine(
  colorize(),
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp, stack }) => {
    return stack
      ? `[${timestamp}] ${level}: ${message}\n${stack}`
      : `[${timestamp}] ${level}: ${message}`;
  })
);

const prodFormat = combine(
  timestamp(),
  errors({ stack: true }),
  redactFormat,
  json()
);

const logger = createLogger({
  level: process.env.NODE_ENV === 'production' ? 'warn' : 'debug',
  format: process.env.NODE_ENV === 'production' ? prodFormat : devFormat,
  transports: [
    new transports.Console(),
    new transports.File({
      filename: path.join(process.cwd(), 'logs', 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5 MB
      maxFiles: 5,
    }),
    new transports.File({
      filename: path.join(process.cwd(), 'logs', 'combined.log'),
      maxsize: 5242880,
      maxFiles: 5,
    }),
  ],
});

module.exports = logger;
module.exports.redact = redact;
