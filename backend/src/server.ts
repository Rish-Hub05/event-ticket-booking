import mongoose from 'mongoose';
import { createApp } from './app';
import { loadConfig } from './config/env';
import { buildServices } from './container';
import { createMongoRepositories } from './infrastructure/mongo/createMongoRepositories';
import { ensureAdmin, seedSampleEvents } from './infrastructure/mongo/seed';
import { BcryptPasswordHasher } from './infrastructure/security/BcryptPasswordHasher';

async function main() {
  const config = loadConfig();
  await mongoose.connect(config.mongoUri);
  await mongoose.connection.syncIndexes();
  console.log('Connected to MongoDB');

  // Optional start-up seeding for hosts without shell access (e.g. Render free tier).
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const email = await ensureAdmin({ name: process.env.ADMIN_NAME ?? 'Admin', email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
    console.log(`Admin account ready: ${email}`);
  }
  if (process.env.SEED_SAMPLE_EVENTS === 'true') console.log(`Sample events ready (${await seedSampleEvents()})`);

  const services = buildServices({
    ...createMongoRepositories(),
    hasher: new BcryptPasswordHasher(),
    jwtSecret: config.jwtSecret,
    jwtExpiresIn: config.jwtExpiresIn,
    clock: () => new Date(),
  });

  const app = createApp(services, { clientOrigin: config.clientOrigin, staticDir: config.staticDir });
  app.listen(config.port, () => console.log(`API listening on http://localhost:${config.port}`));
}

main().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});
