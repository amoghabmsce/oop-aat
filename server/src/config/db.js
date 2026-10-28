import dns from 'dns';
import mongoose from 'mongoose';

/**
 * Connect to MongoDB database
 * Uses local connection string by default (e.g. mongodb://127.0.0.1:27017/campus_connect)
 */
export const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/campus_connect';

  // Fix for Node.js DNS SRV resolution issues on Windows / local ISPs
  if (mongoUri.startsWith('mongodb+srv://')) {
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    } catch {
      // Ignore if environment does not allow overriding DNS servers
    }
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[MongoDB] Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.warn(
      `[MongoDB] Warning: Could not connect to MongoDB at ${mongoUri}. ` +
        `Error: ${error.message}. ` +
        `Server will continue running for health and skeleton checks.`
    );
  }
};
