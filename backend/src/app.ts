import express from 'express';
import type { Services } from './container';

export function createApp(_services: Services) {
  const app = express();
  return app;
}
