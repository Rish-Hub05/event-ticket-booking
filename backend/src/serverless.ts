import type { IncomingMessage, ServerResponse } from 'http';
import { createProductionApp } from './bootstrap';

/**
 * Vercel serverless entry. The app (and its MongoDB connection) is created
 * once per function instance and reused by later invocations.
 */
let appPromise: ReturnType<typeof createProductionApp> | undefined;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  appPromise ??= createProductionApp().catch((error) => {
    appPromise = undefined; // allow a retry on the next request
    throw error;
  });
  const { app } = await appPromise;
  app(req as never, res as never);
}
