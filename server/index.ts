import mongoose from 'mongoose';
import { connectDatabase } from './db.js';
import { ensureIndexes } from './models.js';
import { app, logger } from './app.js';
import { config } from './config.js';
await connectDatabase();
await ensureIndexes();
const server = app.listen(config.PORT, '127.0.0.1', () =>
  logger.info({ port: config.PORT }, 'OCAI API ready'),
);
server.requestTimeout = 20000;
server.headersTimeout = 10000;
server.keepAliveTimeout = 5000;
let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  const deadline = setTimeout(() => process.exit(1), 15000).unref();
  server.close(async () => {
    await mongoose.disconnect();
    clearTimeout(deadline);
    process.exit(0);
  });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
