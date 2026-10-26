import mongoose from 'mongoose';

/**
 * Connect to MongoDB database
 * Uses local connection string by default (e.g. mongodb://127.0.0.1:27017/campus_connect)
 */
export const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/campus_connect';

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 3000,
    });
    console.log(`[MongoDB] Connected: ${conn.connection.host}`);
  } catch (error) {
    console.warn(
      `[MongoDB] Warning: Could not connect to MongoDB at ${mongoUri}. ` +
        `Local MongoDB might not be running yet. Server will continue running for health and skeleton checks.`
    );
  }
};
