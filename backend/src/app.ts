import fs from 'fs';
import path from 'path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import type { Services } from './container';
import { errorHandler, notFoundHandler } from './http/middleware/errorHandler';
import { authRoutes } from './http/routes/authRoutes';
import { bookingRoutes } from './http/routes/bookingRoutes';
import { eventRoutes } from './http/routes/eventRoutes';

export interface AppOptions {
  /** Allowed CORS origin for the frontend in development. */
  clientOrigin?: string;
  /** If set and present, the built React app is served from here (single-service deployment). */
  staticDir?: string;
}

/** Build the Express application. Pure wiring: no database or network side effects. */
export function createApp({ authService, eventService, bookingService }: Services, options: AppOptions = {}) {
  const app = express();

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors(options.clientOrigin ? { origin: options.clientOrigin } : undefined));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes(authService));
  app.use('/api/events', eventRoutes(authService, eventService, bookingService));
  app.use('/api/bookings', bookingRoutes(authService, bookingService));
  app.use('/api', notFoundHandler);

  if (options.staticDir && fs.existsSync(options.staticDir)) {
    const staticDir = options.staticDir;
    app.use(express.static(staticDir));
    // SPA fallback: let React Router handle client-side routes.
    app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(staticDir, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
