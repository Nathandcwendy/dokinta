/**
 * Express application factory configuring security headers, CORS, JSON parsing,
 * `/api/v1` routing, 404 handling, and centralized error formatting.
 * Kept separate from `server.ts` so Supertest can test the Express app without binding a port.
 */
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { requestLogger } from './middleware/requestLogger.js';
import { apiV1Router } from './routes/index.js';

/**
 * Checks whether an HTTP Origin belongs to localhost or a private RFC-1918 LAN address
 * so phones/tablets on the same local network can call the dev API without CORS errors.
 */
function isLocalNetworkOrigin(origin: string): boolean {
  try {
    const { hostname, protocol } = new URL(origin);
    if (protocol !== 'http:' && protocol !== 'https:') return false;
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.local')) {
      return true;
    }
    return (
      /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
      /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
      /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(hostname)
    );
  } catch {
    return false;
  }
}

/**
 * Builds and configures the Dokinta Express application instance.
 */
export function createApp(): Express {
  const app = express();

  // Trust the first reverse proxy (Railway / cloud load balancer) so rate-limiting sees real client IPs.
  app.set('trust proxy', 1);

  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin: (requestOrigin, callback) => {
        // Allow server-to-server / Postman / curl requests with no Origin header.
        if (!requestOrigin) {
          callback(null, true);
          return;
        }
        if (allowedOrigins.includes(requestOrigin)) {
          callback(null, true);
          return;
        }
        // In non-production environments, also allow same-LAN devices (e.g. http://192.168.x.x:5173).
        if (env.NODE_ENV !== 'production' && isLocalNetworkOrigin(requestOrigin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(requestLogger);

  app.use('/api/v1', apiV1Router);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
