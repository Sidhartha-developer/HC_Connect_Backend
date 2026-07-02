const mongoose = require('mongoose');
const config = require('./index');
const logger = require('../utils/logger');

const MONGO_OPTIONS = {
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  maxPoolSize: 10,
  minPoolSize: 2,
};

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(
      config.mongo.uri,
      MONGO_OPTIONS
    );

    logger.info(`MongoDB connected: ${conn.connection.host}`);

    return conn;
  } catch (err) {
    logger.error(`MongoDB connection error: ${err.message}`);
    throw err; // VERY IMPORTANT
  }
};

mongoose.connection.on('error', (err) => {
  logger.error(`MongoDB error: ${err.message}`);
});

module.exports = connectDB;