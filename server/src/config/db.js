const mongoose = require('mongoose');

/**
 * Connect to MongoDB Atlas using MONGODB_URI from environment variables.
 * Never logs the connection string or credentials.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri || !mongoUri.trim()) {
    throw new Error('MONGODB_URI is missing in environment configuration.');
  }

  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host} (db: ${conn.connection.name})`);
    return conn;
  } catch (error) {
    // Redact any URI credentials if a driver error includes a connection string
    const safeMessage = (error.message || 'Unknown database connection error').replace(
      /mongodb(\+srv)?:\/\/[^\s]+/gi,
      '[REDACTED_MONGODB_URI]'
    );
    throw new Error(`MongoDB connection failed: ${safeMessage}`);
  }
};

module.exports = connectDB;
