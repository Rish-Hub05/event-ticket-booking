/**
 * Create (or promote) the admin account from ADMIN_* environment variables,
 * and optionally insert sample events with `--with-sample-events`.
 * Public registration never creates admins, so this is how the first one is made.
 */
import mongoose from 'mongoose';
import { loadConfig } from '../config/env';
import { BcryptPasswordHasher } from '../infrastructure/security/BcryptPasswordHasher';
import { EventModel, UserModel } from '../infrastructure/mongo/models';

const daysFromNow = (days: number, hour = 19) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const SAMPLE_EVENTS = [
  { code: 'ARIJIT-MUM', name: 'Arijit Singh Live in Concert', venue: 'DY Patil Stadium, Mumbai', category: 'concert', dateTime: daysFromNow(12), ticketPrice: 2499, seatsAvailable: 250 },
  { code: 'JSCONF-BLR', name: 'JSConf India 2027', venue: 'NIMHANS Convention Centre, Bengaluru', category: 'conference', dateTime: daysFromNow(25, 9), ticketPrice: 5999, seatsAvailable: 120 },
  { code: 'IPL-CSK-MI', name: 'CSK vs MI: IPL Classic', venue: 'M. A. Chidambaram Stadium, Chennai', category: 'sports', dateTime: daysFromNow(40, 19), ticketPrice: 1800, seatsAvailable: 500 },
  { code: 'MUGHAL-E-AZAM', name: 'Mughal-E-Azam: The Musical', venue: 'NCPA, Mumbai', category: 'theatre', dateTime: daysFromNow(8, 20), ticketPrice: 3500, seatsAvailable: 60 },
  { code: 'ZAKIR-DEL', name: 'Zakir Khan: Papa Yaar', venue: 'Siri Fort Auditorium, Delhi', category: 'comedy', dateTime: daysFromNow(5, 21), ticketPrice: 999, seatsAvailable: 4 },
  { code: 'SUNBURN-GOA', name: 'Sunburn Festival', venue: 'Vagator, Goa', category: 'festival', dateTime: daysFromNow(60, 16), ticketPrice: 4500, seatsAvailable: 0 },
];

async function main() {
  const config = loadConfig();
  const email = (process.env.ADMIN_EMAIL ?? 'admin@example.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? 'Admin@123';
  const name = process.env.ADMIN_NAME ?? 'Admin';

  await mongoose.connect(config.mongoUri);
  await mongoose.connection.syncIndexes();

  const passwordHash = await new BcryptPasswordHasher().hash(password);
  await UserModel.updateOne(
    { email },
    { $set: { role: 'admin' }, $setOnInsert: { name, email, passwordHash } },
    { upsert: true },
  );
  console.log(`Admin ready: ${email}`);

  if (process.argv.includes('--with-sample-events')) {
    for (const event of SAMPLE_EVENTS) {
      await EventModel.updateOne({ code: event.code }, { $setOnInsert: event }, { upsert: true });
    }
    console.log(`Sample events ready (${SAMPLE_EVENTS.length})`);
  }

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
