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

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `[Campus Connect Server] Port ${PORT} is already in use. Stop the existing process using port ${PORT} to allow the server to start.`
    );
  } else {
    console.error('[Campus Connect Server] Server error:', err.message);
  }
});

process.on('unhandledRejection', (reason) => {
  console.error('[Campus Connect Server] Unhandled Promise Rejection:', reason?.message || reason);
});

process.on('uncaughtException', (err) => {
  console.error('[Campus Connect Server] Uncaught Exception:', err.message);
});

// Graceful shutdown handling
process.on('SIGTERM', () => {
  console.log('[Server] SIGTERM received. Closing HTTP server cleanly...');
  server.close(() => {
    console.log('[Server] Process terminated.');
  });
});
