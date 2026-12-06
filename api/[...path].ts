import type { IncomingMessage, ServerResponse } from 'node:http';
import type express from 'express';
import { createApp } from '../server/app';
import { createDatabase, seedMarketplaceData } from '../server/db';

let cachedApp: express.Express | null = null;

function getApp(): express.Express {
  if (!cachedApp) {
    const db = createDatabase();
    seedMarketplaceData(db);
    cachedApp = createApp(db);
  }
  return cachedApp;
}

export default function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.url && !req.url.startsWith('/api')) {
    req.url = `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
  }
  const app = getApp();
  return app(req as Parameters<express.Express>[0], res as Parameters<express.Express>[1]);
}
