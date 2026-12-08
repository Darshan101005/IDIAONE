import 'dotenv/config';
import mongoose from 'mongoose';
import { resolveSrv, resolveTxt } from 'node:dns/promises';
import { readFile, writeFile } from 'node:fs/promises';
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('Set MONGODB_URI in .env first.');
async function connect(value: string) {
  await mongoose.connect(value, { serverSelectionTimeoutMS: 12000, maxPoolSize: 2 });
  await mongoose.connection.db!.admin().ping();
  await mongoose.disconnect();
}
try {
  await connect(uri);
  console.log('MongoDB connection and ping succeeded.');
} catch (error: any) {
  await mongoose.disconnect();
  console.error(`Primary connection failed (${error.name}). Credentials were not logged.`);
  if (!uri.startsWith('mongodb+srv://')) process.exit(1);
  try {
    const url = new URL(uri),
      records = await resolveSrv(`_mongodb._tcp.${url.hostname}`),
      txt = await resolveTxt(url.hostname);
    const query = new URLSearchParams(txt.map((parts) => parts.join('')).join('&'));
    url.searchParams.forEach((v, k) => query.set(k, v));
    query.set('tls', 'true');
    const fallback = `mongodb://${url.username}:${url.password}@${records.map((r) => `${r.name}:${r.port}`).join(',')}${url.pathname || '/idiaone'}?${query}`;
    await connect(fallback);
    console.log('Standard non-SRV connection succeeded. TLS remains enabled.');
    if (process.argv.includes('--save-fallback')) {
      const env = await readFile('.env', 'utf8');
      await writeFile('.env', env.replace(/^MONGODB_URI=.*$/m, `MONGODB_URI=${fallback}`));
      console.log('Saved the working non-SRV URI to ignored .env.');
    }
  } catch (fallbackError: any) {
    console.error(
      `Fallback failed (${fallbackError.name}). If SRV DNS is unavailable, copy the standard connection string from Atlas and keep tls=true and replicaSet.`,
    );
    process.exitCode = 1;
  }
}
