import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(
    `[Campus Connect DBMS] Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`
  );
  console.log(`[Campus Connect DBMS] Health check: http://localhost:${PORT}/api/health`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[Campus Connect DBMS] Port ${PORT} is already in use.`);
  } else {
    console.error('[Campus Connect DBMS] Server error:', err.message);
  }
});

process.on('SIGTERM', () => {
  console.log('[Campus Connect DBMS] SIGTERM received. Closing HTTP server...');
  server.close(() => {
    console.log('[Campus Connect DBMS] Server closed.');
  });
});
