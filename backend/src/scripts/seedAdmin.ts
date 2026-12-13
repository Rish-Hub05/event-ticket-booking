/**
 * Create (or promote) the admin account from ADMIN_* environment variables,
 * and optionally insert sample events with `--with-sample-events`.
 * Public registration never creates admins, so this is how the first one is made.
 */
import mongoose from 'mongoose';
import { loadConfig } from '../config/env';
import { ensureAdmin, seedSampleEvents } from '../infrastructure/mongo/seed';

async function main() {
  const config = loadConfig();
  await mongoose.connect(config.mongoUri);
  await mongoose.connection.syncIndexes();

  const email = await ensureAdmin({
    name: process.env.ADMIN_NAME ?? 'Admin',
    email: process.env.ADMIN_EMAIL ?? 'admin@example.com',
    password: process.env.ADMIN_PASSWORD ?? 'Admin@123',
  });
  console.log(`Admin ready: ${email}`);

  if (process.argv.includes('--with-sample-events')) {
    console.log(`Sample events ready (${await seedSampleEvents()})`);
  }
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
