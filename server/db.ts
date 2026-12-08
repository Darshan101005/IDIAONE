import mongoose from 'mongoose';
import { config } from './config';
mongoose.set('strictQuery', true);
mongoose.set('bufferCommands', false);
export async function connectDatabase() {
  await mongoose.connect(config.MONGODB_URI, {
    maxPoolSize: 30,
    minPoolSize: 2,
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
