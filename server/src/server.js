import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';
import { connectDB } from './config/db.js';

const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Start Express HTTP Server
const server = app.listen(PORT, () => {
  console.log(
    `[Campus Connect Server] Running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`
  );
  console.log(
    `[Campus Connect Server] Health check available at: http://localhost:${PORT}/api/health`
  );
});

// Graceful shutdown handling
process.on('SIGTERM', () => {
  console.log('[Server] SIGTERM received. Closing HTTP server cleanly...');
  server.close(() => {
    console.log('[Server] Process terminated.');
  });
});
