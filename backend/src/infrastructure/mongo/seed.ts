/** Idempotent seeding helpers shared by the seed script and server start-up. */
import { BcryptPasswordHasher } from '../security/BcryptPasswordHasher';
import { EventModel, UserModel } from './models';

export async function ensureAdmin({ name, email, password }: { name: string; email: string; password: string }) {
  const normalisedEmail = email.toLowerCase();
  const passwordHash = await new BcryptPasswordHasher().hash(password);
  // Existing accounts are promoted but keep their password; new ones get the configured password.
  await UserModel.updateOne(
    { email: normalisedEmail },
    { $set: { role: 'admin' }, $setOnInsert: { name, email: normalisedEmail, passwordHash } },
    { upsert: true },
  );
  return normalisedEmail;
}

const daysFromNow = (days: number, hour: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
};

export const sampleEvents = () => [
  { code: 'ZAKIR-DEL', name: 'Zakir Khan: Papa Yaar', venue: 'Siri Fort Auditorium, Delhi', category: 'comedy', dateTime: daysFromNow(5, 21), ticketPrice: 999, seatsAvailable: 4 },
  { code: 'MUGHAL-E-AZAM', name: 'Mughal-E-Azam: The Musical', venue: 'NCPA, Mumbai', category: 'theatre', dateTime: daysFromNow(8, 20), ticketPrice: 3500, seatsAvailable: 60 },
  { code: 'ARIJIT-MUM', name: 'Arijit Singh Live in Concert', venue: 'DY Patil Stadium, Mumbai', category: 'concert', dateTime: daysFromNow(12, 19), ticketPrice: 2499, seatsAvailable: 250 },
  { code: 'JSCONF-BLR', name: 'JSConf India 2027', venue: 'NIMHANS Convention Centre, Bengaluru', category: 'conference', dateTime: daysFromNow(25, 9), ticketPrice: 5999, seatsAvailable: 120 },
  { code: 'IPL-CSK-MI', name: 'CSK vs MI: IPL Classic', venue: 'M. A. Chidambaram Stadium, Chennai', category: 'sports', dateTime: daysFromNow(40, 19), ticketPrice: 1800, seatsAvailable: 500 },
  { code: 'SUNBURN-GOA', name: 'Sunburn Festival', venue: 'Vagator, Goa', category: 'festival', dateTime: daysFromNow(60, 16), ticketPrice: 4500, seatsAvailable: 0 },
];

/** Insert sample events whose codes do not exist yet; existing events are left untouched. */
export async function seedSampleEvents() {
  const events = sampleEvents();
  for (const event of events) {
    await EventModel.updateOne({ code: event.code }, { $setOnInsert: event }, { upsert: true });
  }
  return events.length;
}
