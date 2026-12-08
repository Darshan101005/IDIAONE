import { connectDatabase } from '../server/db';
import { ensureIndexes } from '../server/models';
import { seedData } from '../server/seed-data';
import mongoose from 'mongoose';

await connectDatabase();
await ensureIndexes();
await seedData();
console.log(
  'Seeded award categories and primary administrator account. Existing data was preserved.',
);
await mongoose.disconnect();
