/**
 * Repository contract tests. The same behavioural spec runs against the
 * in-memory fakes (fast suite) and the Mongoose adapters (integration
 * suite), so the fakes used in unit tests cannot drift from production.
 */
import type { BookingRepository, EventRepository, UserRepository } from '../../src/domain/ports';
import type { NewEvent } from '../../src/domain/models';
import { FIXED_NOW, inDays } from '../helpers/builders';

export interface RepositoryFactory {
  users: () => UserRepository;
  events: () => EventRepository;
  bookings: () => BookingRepository;
  /** A syntactically valid id that does not exist in the store. */
  missingId: string;
}

const newEvent = (overrides: Partial<NewEvent> = {}): NewEvent => ({
  code: `C-${Math.random().toString(36).slice(2, 9).toUpperCase()}`,
  name: 'Arijit Singh Live',
  venue: 'Jawaharlal Nehru Stadium, Delhi',
  category: 'concert',
  dateTime: inDays(10),
  ticketPrice: 1999,
  seatsAvailable: 10,
  ...overrides,
});

export function describeRepositoryContracts(label: string, factory: RepositoryFactory) {
  describe(`${label}: UserRepository`, () => {
    it('creates users and finds them by id and by (lower-cased) email', async () => {
      const users = factory.users();
      const created = await users.create({ name: 'Meera', email: 'Meera@Example.com', passwordHash: 'h', role: 'user' });

      expect(created).toMatchObject({ id: expect.any(String), email: 'meera@example.com', role: 'user' });
      await expect(users.findById(created.id)).resolves.toMatchObject({ name: 'Meera' });
      await expect(users.findByEmail('meera@example.com')).resolves.toMatchObject({ id: created.id });
    });

    it('returns null for unknown users and malformed ids', async () => {
      const users = factory.users();
      await expect(users.findById(factory.missingId)).resolves.toBeNull();
      await expect(users.findById('not-an-id')).resolves.toBeNull();
      await expect(users.findByEmail('ghost@example.com')).resolves.toBeNull();
    });
  });

  describe(`${label}: EventRepository`, () => {
    it('creates, reads, updates and deletes events', async () => {
      const events = factory.events();
      const created = await events.create(newEvent({ code: 'CRUD-1' }));

      expect(created.id).toEqual(expect.any(String));
      await expect(events.findByCode('CRUD-1')).resolves.toMatchObject({ id: created.id });
      await expect(events.update(created.id, { name: 'Renamed' })).resolves.toMatchObject({ name: 'Renamed', code: 'CRUD-1' });
      await expect(events.delete(created.id)).resolves.toBe(true);
      await expect(events.findById(created.id)).resolves.toBeNull();
      await expect(events.delete(created.id)).resolves.toBe(false);
    });

    it('handles missing and malformed ids gracefully', async () => {
      const events = factory.events();
      await expect(events.findById('not-an-id')).resolves.toBeNull();
      await expect(events.update(factory.missingId, { name: 'x' })).resolves.toBeNull();
      await expect(events.delete('not-an-id')).resolves.toBe(false);
      await expect(events.reserveSeats('not-an-id', 1, FIXED_NOW)).resolves.toBeNull();
      await expect(events.releaseSeats(factory.missingId, 1)).resolves.toBeNull();
    });

    it('returns upcoming events only, soonest first', async () => {
      const events = factory.events();
      await events.create(newEvent({ name: 'past', dateTime: inDays(-1) }));
      await events.create(newEvent({ name: 'later', dateTime: inDays(9) }));
      await events.create(newEvent({ name: 'soon', dateTime: inDays(1) }));

      const names = (await events.findUpcoming(FIXED_NOW)).map((e) => e.name);
      expect(names).toEqual(['soon', 'later']);
    });

    it('searches by text (case-insensitive, regex-safe), category, date and price', async () => {
      const events = factory.events();
      await events.create(newEvent({ name: 'Standup (Late Show)', venue: 'Canvas Laugh Club', category: 'comedy', ticketPrice: 300, dateTime: inDays(2) }));
      await events.create(newEvent({ name: 'Pro Kabaddi', venue: 'Sree Kanteerava', category: 'sports', ticketPrice: 900, dateTime: inDays(20) }));

      const names = async (c: Parameters<EventRepository['search']>[0]) => (await events.search(c)).map((e) => e.name);

      expect(await names({ name: '(late' })).toEqual(['Standup (Late Show)']);
      expect(await names({ venue: 'KANTEERAVA' })).toEqual(['Pro Kabaddi']);
      expect(await names({ category: 'comedy' })).toEqual(['Standup (Late Show)']);
      expect(await names({ from: inDays(10), to: inDays(30) })).toEqual(['Pro Kabaddi']);
      expect(await names({ minPrice: 300, maxPrice: 300 })).toEqual(['Standup (Late Show)']);
      expect(await names({})).toEqual(['Standup (Late Show)', 'Pro Kabaddi']);
    });

    it('reserves seats only when enough remain and the event has not started', async () => {
      const events = factory.events();
      const event = await events.create(newEvent({ seatsAvailable: 3 }));
      const past = await events.create(newEvent({ seatsAvailable: 3, dateTime: inDays(-1) }));

      await expect(events.reserveSeats(event.id, 2, FIXED_NOW)).resolves.toMatchObject({ seatsAvailable: 1 });
      await expect(events.reserveSeats(event.id, 2, FIXED_NOW)).resolves.toBeNull();
      await expect(events.reserveSeats(past.id, 1, FIXED_NOW)).resolves.toBeNull();
      await expect(events.findById(event.id)).resolves.toMatchObject({ seatsAvailable: 1 });
    });

    it('never oversells under concurrent reservations', async () => {
      const events = factory.events();
      const event = await events.create(newEvent({ seatsAvailable: 5 }));

      const results = await Promise.all(Array.from({ length: 10 }, () => events.reserveSeats(event.id, 1, FIXED_NOW)));

      expect(results.filter(Boolean)).toHaveLength(5);
      await expect(events.findById(event.id)).resolves.toMatchObject({ seatsAvailable: 0 });
    });

    it('releases seats', async () => {
      const events = factory.events();
      const event = await events.create(newEvent({ seatsAvailable: 3 }));
      await expect(events.releaseSeats(event.id, 4)).resolves.toMatchObject({ seatsAvailable: 7 });
    });
  });

  describe(`${label}: BookingRepository`, () => {
    const newBooking = (userId: string, eventId: string, bookedAt = FIXED_NOW) => ({
      userId,
      eventId,
      event: { code: 'SNAP-1', name: 'Snapshot', venue: 'Somewhere', dateTime: inDays(5) },
      tickets: 2,
      unitPrice: 100,
      totalPrice: 200,
      bookedAt,
      status: 'confirmed' as const,
    });

    it('stores bookings and lists a user’s bookings newest first', async () => {
      const users = factory.users();
      const events = factory.events();
      const bookings = factory.bookings();
      const user = await users.create({ name: 'A', email: 'a@example.com', passwordHash: 'h', role: 'user' });
      const other = await users.create({ name: 'B', email: 'b@example.com', passwordHash: 'h', role: 'user' });
      const event = await events.create(newEvent());

      const first = await bookings.create(newBooking(user.id, event.id, FIXED_NOW));
      const second = await bookings.create(newBooking(user.id, event.id, inDays(1)));
      await bookings.create(newBooking(other.id, event.id));

      expect(first).toMatchObject({ id: expect.any(String), userId: user.id, eventId: event.id, totalPrice: 200 });
      expect((await bookings.findByUser(user.id)).map((b) => b.id)).toEqual([second.id, first.id]);
      await expect(bookings.findById(first.id)).resolves.toMatchObject({ event: { code: 'SNAP-1' } });
    });

    it('cancels a confirmed booking exactly once', async () => {
      const users = factory.users();
      const events = factory.events();
      const bookings = factory.bookings();
      const user = await users.create({ name: 'C', email: 'c@example.com', passwordHash: 'h', role: 'user' });
      const event = await events.create(newEvent());
      const booking = await bookings.create(newBooking(user.id, event.id));

      const results = await Promise.all([bookings.markCancelled(booking.id, FIXED_NOW), bookings.markCancelled(booking.id, FIXED_NOW)]);

      expect(results.filter(Boolean)).toHaveLength(1);
      await expect(bookings.findById(booking.id)).resolves.toMatchObject({ status: 'cancelled', cancelledAt: FIXED_NOW });
    });

    it('returns null for unknown and malformed booking ids', async () => {
      const bookings = factory.bookings();
      await expect(bookings.findById('nope')).resolves.toBeNull();
      await expect(bookings.markCancelled(factory.missingId, FIXED_NOW)).resolves.toBeNull();
      await expect(bookings.findByUser('nope')).resolves.toEqual([]);
    });
  });
}
