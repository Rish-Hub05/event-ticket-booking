import { MongoBookingRepository } from './MongoBookingRepository';
import { MongoEventRepository } from './MongoEventRepository';
import { MongoUserRepository } from './MongoUserRepository';

export const createMongoRepositories = () => ({
  users: new MongoUserRepository(),
  events: new MongoEventRepository(),
  bookings: new MongoBookingRepository(),
});
