import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import apiRoutes from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

// Middleware
const clientUrl =
  (process.env.CLIENT_URL || '').trim().split(/\s+/)[0] || 'http://localhost:5173';
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);

      // In development, allow localhost, 127.0.0.1, private LAN IP addresses, and tunnel providers (ngrok, cloudflare, localtunnel)
      const isLocalOrLan =
        /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/.test(
          origin
        );
      const isDevTunnel =
        /^https:\/\/[a-zA-Z0-9.-]+\.(ngrok-free\.(dev|app)|ngrok\.app|ngrok\.io|trycloudflare\.com|loca\.lt)(:\d+)?$/.test(
          origin
        );

      if (
        origin === clientUrl ||
        (process.env.NODE_ENV !== 'production' && (isLocalOrLan || isDevTunnel))
      ) {
        return callback(null, true);
      }

      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true, // Allows httpOnly cookies across origins
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Mount API routes
app.use('/api', apiRoutes);

// Fallback for undefined routes
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      message: `Cannot ${req.method} ${req.originalUrl} - Route not found`,
    },
  });
});

// Centralized error handling
app.use(errorHandler);

export default app;
