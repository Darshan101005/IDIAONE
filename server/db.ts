import mongoose from 'mongoose';
import { config } from './config.js';

mongoose.set('strictQuery', true);
mongoose.set('bufferCommands', false);

export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) return;
  const isServerless = Boolean(process.env.VERCEL);
  await mongoose.connect(config.MONGODB_URI, {
    maxPoolSize: isServerless ? 10 : 30,
    minPoolSize: isServerless ? 0 : 2,
    maxConnecting: 2,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 15000,
    waitQueueTimeoutMS: 5000,
    autoIndex: false,
  });
  const hello = await mongoose.connection.db!.admin().command({ hello: 1 });
  if (!hello.setName && hello.msg !== 'isdbgrid')
    throw new Error('MongoDB must be a replica set or Atlas cluster for transaction safety.');
}
