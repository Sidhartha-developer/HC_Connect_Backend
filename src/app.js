const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const compression = require('compression');
const mongoSanitize = require('./middlewares/mongoSanitize');
const requestId = require('express-request-id').default;

const config = require('./config');
const routes = require('./routes');
const { errorHandler, notFoundHandler } = require('./middlewares/errorHandler');
const { apiLimiter } = require('./middlewares/rateLimiter');
const enforceJsonContentType = require('./middlewares/enforceJsonContentType');
const logger = require('./utils/logger');

const app = express();

// ─── Request ID ────────────────────────────────────────────
app.use(requestId());
app.use((req, res, next) => {
  res.setHeader('X-Request-Id', req.id);
  res.setHeader('Cache-Control', 'no-store');
  req.setTimeout(config.server.requestTimeoutMs);
  next();
});

// ─── Security headers ──────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc:  ["'self'"],
      styleSrc:   ["'self'"],
      imgSrc:     ["'self'", 'data:', 'https://res.cloudinary.com'],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// ─── CORS ─────────────────────────────────────────────────
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || config.clientUrls.includes(origin)) return cb(null, true);
    cb(new Error(`CORS policy: origin ${origin} is not allowed.`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Request-Id'],
}));

// ─── Compression ───────────────────────────────────────────
app.use(compression());

// ─── Body parsing ─────────────────────────────────────────
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: true, limit: '50kb' }));
app.use(cookieParser());

// ─── NoSQL injection sanitization ─────────────────────────
app.use(mongoSanitize);

// ─── FIX L-8: Content-Type enforcement on mutating routes ─
app.use('/api', enforceJsonContentType);

// ─── FIX L-1: Tiered Morgan logging — errors verbose, success concise ──
if (config.env !== 'test') {
  app.use(morgan('combined', {
    stream: { write: (msg) => logger.warn(msg.trim()) },
    skip: (_req, res) => res.statusCode < 400,
  }));
  app.use(morgan('short', {
    stream: { write: (msg) => logger.info(msg.trim()) },
    skip: (req, res) => {
      if (res.statusCode >= 400) return true;
      return ['/api/health', '/api/auth/refresh'].some((p) => req.url.startsWith(p));
    },
  }));
}

// ─── Trust proxy ───────────────────────────────────────────
app.set('trust proxy', 1);

// ─── Global rate limiter ───────────────────────────────────
app.use('/api', apiLimiter);

// ─── API Routes ────────────────────────────────────────────
app.use('/api', routes);

// ─── 404 & Error handlers ──────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
