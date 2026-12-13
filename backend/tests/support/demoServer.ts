/**
 * Demo harness used to capture README screenshots without a database:
 * boots the real Express app and React build on in-memory repositories
 * with sample data. Not used by the application itself.
 *   npx tsx tests/support/demoServer.ts
 */
import path from 'path';
import { createApp } from '../../src/app';
import { buildServices } from '../../src/container';
import { BcryptPasswordHasher } from '../../src/infrastructure/security/BcryptPasswordHasher';
import { InMemoryBookingRepository, InMemoryEventRepository, InMemoryUserRepository } from '../fakes/inMemoryRepositories';

const day = (d: number, hour: number) => {
  const date = new Date();
  date.setDate(date.getDate() + d);
  date.setHours(hour, 0, 0, 0);
  return date;
};

async function main() {
  const users = new InMemoryUserRepository();
  const events = new InMemoryEventRepository();
  const bookings = new InMemoryBookingRepository();
  const hasher = new BcryptPasswordHasher(4);
  const services = buildServices({ users, events, bookings, hasher, jwtSecret: 'demo', jwtExpiresIn: '1d', clock: () => new Date() });

  await users.create({ name: 'Admin', email: 'admin@example.com', passwordHash: await hasher.hash('Admin@123'), role: 'admin' });
  const { user } = await services.authService.register({ name: 'Rishabh Choraria', email: 'rishabh@example.com', password: 'secret123' });

  const sample = [
    { code: 'ZAKIR-DEL', name: 'Zakir Khan: Papa Yaar', venue: 'Siri Fort Auditorium, Delhi', category: 'comedy', dateTime: day(5, 21), ticketPrice: 999, seatsAvailable: 4 },
    { code: 'MUGHAL-E-AZAM', name: 'Mughal-E-Azam: The Musical', venue: 'NCPA, Mumbai', category: 'theatre', dateTime: day(8, 20), ticketPrice: 3500, seatsAvailable: 60 },
    { code: 'ARIJIT-MUM', name: 'Arijit Singh Live in Concert', venue: 'DY Patil Stadium, Mumbai', category: 'concert', dateTime: day(12, 19), ticketPrice: 2499, seatsAvailable: 250 },
    { code: 'JSCONF-BLR', name: 'JSConf India 2027', venue: 'NIMHANS Convention Centre, Bengaluru', category: 'conference', dateTime: day(25, 9), ticketPrice: 5999, seatsAvailable: 120 },
    { code: 'IPL-CSK-MI', name: 'CSK vs MI: IPL Classic', venue: 'M. A. Chidambaram Stadium, Chennai', category: 'sports', dateTime: day(40, 19), ticketPrice: 1800, seatsAvailable: 500 },
    { code: 'SUNBURN-GOA', name: 'Sunburn Festival', venue: 'Vagator, Goa', category: 'festival', dateTime: day(60, 16), ticketPrice: 4500, seatsAvailable: 0 },
  ];
  const created = [];
  for (const e of sample) created.push(await services.eventService.create({ ...e, dateTime: e.dateTime.toISOString() }));

  await services.bookingService.book(user.id, created[2].id, { tickets: 2 });
  const toCancel = await services.bookingService.book(user.id, created[1].id, { tickets: 1 });
  await services.bookingService.cancel(user.id, toCancel.id);
  await services.bookingService.book(user.id, created[3].id, { tickets: 1 });

  const app = createApp(services, { staticDir: path.resolve(__dirname, '../../../frontend/dist') });
  const port = Number(process.env.PORT ?? 4100);
  app.listen(port, () => console.log(`Demo running on http://localhost:${port}`));
}

main();
