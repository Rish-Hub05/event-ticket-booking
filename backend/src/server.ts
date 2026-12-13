import mongoose from 'mongoose';
import { createApp } from './app';
import { loadConfig } from './config/env';
import { buildServices } from './container';
import { createMongoRepositories } from './infrastructure/mongo/createMongoRepositories';
import { BcryptPasswordHasher } from './infrastructure/security/BcryptPasswordHasher';

async function main() {
  const config = loadConfig();
  await mongoose.connect(config.mongoUri);
  await mongoose.connection.syncIndexes();
  console.log('Connected to MongoDB');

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
