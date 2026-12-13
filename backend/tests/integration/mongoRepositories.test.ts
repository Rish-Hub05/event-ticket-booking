/**
 * Runs the repository contract against real MongoDB (mongodb-memory-server
 * downloads and starts a mongod binary). Run with `npm run test:integration`.
 */
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoBookingRepository } from '../../src/infrastructure/mongo/MongoBookingRepository';
import { MongoEventRepository } from '../../src/infrastructure/mongo/MongoEventRepository';
import { MongoUserRepository } from '../../src/infrastructure/mongo/MongoUserRepository';
import { EventModel } from '../../src/infrastructure/mongo/models';
import { describeRepositoryContracts } from '../contracts/repositoryContracts';

let mongo: MongoMemoryServer;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await mongoose.connection.syncIndexes();
});

afterEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

describeRepositoryContracts('MongoDB', {
  users: () => new MongoUserRepository(),
  events: () => new MongoEventRepository(),
  bookings: () => new MongoBookingRepository(),
  missingId: new mongoose.Types.ObjectId().toString(),
});

describe('MongoDB: unique event code index', () => {
  it('rejects a duplicate code at the database level as a 409', async () => {
    const events = new MongoEventRepository();
    const base = {
      name: 'Dup',
      venue: 'V',
      category: 'sports' as const,
      dateTime: new Date('2030-01-01'),
      ticketPrice: 1,
      seatsAvailable: 1,
    };
    await events.create({ ...base, code: 'UNIQUE-1' });

    await expect(events.create({ ...base, code: 'UNIQUE-1' })).rejects.toMatchObject({ status: 409, code: 'EVENT_CODE_TAKEN' });
    await expect(EventModel.countDocuments({ code: 'UNIQUE-1' })).resolves.toBe(1);
  });
});
