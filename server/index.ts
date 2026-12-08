import mongoose from 'mongoose';
import { connectDatabase } from './db';
import { ensureIndexes } from './models';
import { app, logger } from './app';
import { config } from './config';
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
