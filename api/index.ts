import type { IncomingMessage, ServerResponse } from 'node:http';
import { connectDatabase } from '../server/db.js';
import { ensureIndexes } from '../server/models.js';
import { app } from '../server/app.js';

let initPromise: Promise<void> | null = null;

function ensureReady() {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDatabase();
      await ensureIndexes();
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await ensureReady();
  return (app as unknown as (r: IncomingMessage, s: ServerResponse) => void)(req, res);
}

