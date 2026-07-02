// Ensure env vars are loaded before anything else
require('./config');

const http = require('http');
const app = require('./app');
const connectDB = require('./config/database');
const config = require('./config');
const logger = require('./utils/logger');
const { runJobs, stopAll } = require('./jobs/scheduler');
const adminService = require('./modules/admin/admin.service');
const fs = require('fs');
const path = require('path');

// ─── Register all models (ensures pre-save hooks can reference Counter) ──
require('./modules/admin/counter.model');
require('./modules/user/user.model');
require('./modules/vendor/vendor.model');
require('./modules/admin/adminUser.model');
require('./modules/lead/lead.model');
require('./modules/appointment/appointment.model');
require('./modules/review/review.model');
require('./modules/blog/blog.model');
require('./modules/ticket/ticket.model');
require('./modules/notification/notification.model');
require('./modules/subscription/subscription.model');
require('./modules/payment/payment.model');
require('./modules/category/category.model');
require('./modules/affiliate/affiliate.model');
require('./modules/settings/settings.model');
require('./modules/loginLog/loginLog.model');

// ─── Ensure logs directory exists ─────────────────────────
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir);

const server = http.createServer(app);
server.requestTimeout = config.server.requestTimeoutMs;
server.headersTimeout = config.server.headersTimeoutMs;
server.keepAliveTimeout = config.server.keepAliveTimeoutMs;

// ─── Graceful shutdown ─────────────────────────────────────
const shutdown = (signal) => {
  logger.info(`${signal} received. Shutting down gracefully...`);
  stopAll();
  server.close(async () => {
    try {
      const mongoose = require('mongoose');
      await mongoose.connection.close();
      logger.info('MongoDB connection closed.');
    } catch (err) {
      logger.error(`Error during shutdown: ${err.message}`);
    }
    process.exit(0);
  });

  // Force exit after 10 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after timeout.');
    process.exit(1);
  }, config.server.shutdownTimeoutMs).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// ─── Unhandled rejections / exceptions ────────────────────
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection.', {
    reason: reason?.message || String(reason),
    stack: reason?.stack,
  });
  shutdown('unhandledRejection');
});

process.on('uncaughtException', (err) => {
  logger.error(`Uncaught Exception: ${err.message}`, { stack: err.stack });
  process.exit(1);
});

// ─── Bootstrap ────────────────────────────────────────────
const bootstrap = async () => {
  try {
    // 1. Connect DB
    await connectDB();

    // 2. Seed super admin (idempotent)
    await adminService.seedSuperAdmin();

    // 3. Start cron jobs
    if (config.env !== 'test') runJobs();

    // 4. Start HTTP server
    server.listen(config.port, () => {
      logger.info(`✅ HC Connect API running on port ${config.port} [${config.env}]`);
      logger.info(`   Health: http://localhost:${config.port}/api/health`);
    });
  }
   catch (err) {
    logger.error(`Bootstrap failed: ${err.message}`);
    process.exit(1);
  }
};

bootstrap();

module.exports = server; // exported for testing
