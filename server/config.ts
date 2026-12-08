import 'dotenv/config';
import { z } from 'zod';
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  MONGODB_URI: z.string().trim().min(1),
  JWT_SECRET: z.string().trim().min(48),
  APP_ORIGIN: z.string().trim().pipe(z.url()).default('http://127.0.0.1:5173'),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
});
export const config = schema.parse(process.env);
if (
  config.NODE_ENV === 'production' &&
  (!config.APP_ORIGIN.startsWith('https://') || config.JWT_SECRET.startsWith('replace-'))
)
  throw new Error('Production requires HTTPS and a random JWT secret.');
