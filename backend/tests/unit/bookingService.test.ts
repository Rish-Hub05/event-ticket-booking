import { BookingService } from '../../src/services/BookingService';
import type { Event } from '../../src/domain/models';
import { InMemoryBookingRepository, InMemoryEventRepository } from '../fakes/inMemoryRepositories';
import { FIXED_NOW, inDays } from '../helpers/builders';

describe('BookingService', () => {
  let events: InMemoryEventRepository;
  let bookings: InMemoryBookingRepository;
  let now: Date;
  let service: BookingService;

  const USER = 'user-1';
  const OTHER_USER = 'user-2';

  const createEvent = (overrides: Partial<Event> = {}) =>
    events.create({
      code: `B-${Math.random().toString(36).slice(2, 8)}`,
      name: 'Sunburn Festival',
      venue: 'Vagator, Goa',
      category: 'festival',
      dateTime: inDays(10),
      ticketPrice: 1200,
      seatsAvailable: 5,
      ...overrides,
    });

  const seatsOf = async (id: string) => (await events.findById(id))?.seatsAvailable;

  beforeEach(() => {
    events = new InMemoryEventRepository();
    bookings = new InMemoryBookingRepository();
    now = FIXED_NOW;
    service = new BookingService(events, bookings, () => now);
  });

  describe('book', () => {
    it('reserves seats and records a confirmed booking with the total price', async () => {
      const event = await createEvent({ seatsAvailable: 5, ticketPrice: 1200 });

      const booking = await service.book(USER, event.id, { tickets: 2 });

      expect(booking).toMatchObject({
        userId: USER,
        eventId: event.id,
        tickets: 2,
        unitPrice: 1200,
        totalPrice: 2400,
        status: 'confirmed',
        bookedAt: FIXED_NOW,
        event: { code: event.code, name: event.name, venue: event.venue, dateTime: event.dateTime },
      });
      expect(await seatsOf(event.id)).toBe(3);
    });

    it('allows booking exactly the remaining seats', async () => {
      const event = await createEvent({ seatsAvailable: 2 });
      await service.book(USER, event.id, { tickets: 2 });
      expect(await seatsOf(event.id)).toBe(0);
    });

    it('keeps the price paid even if the event price changes later', async () => {
      const event = await createEvent({ ticketPrice: 500 });
      const booking = await service.book(USER, event.id, { tickets: 3 });
      await events.update(event.id, { ticketPrice: 9999 });

      const [mine] = await service.listForUser(USER);
      expect(mine.totalPrice).toBe(1500);
      expect(booking.totalPrice).toBe(1500);
    });

    it.each([
      ['zero', 0],
      ['negative', -1],
      ['fractional', 1.5],
      ['non-numeric', 'two'],
      ['missing', undefined],
    ])('rejects a %s ticket count without changing seats', async (_label, tickets) => {
      const event = await createEvent({ seatsAvailable: 5 });

      await expect(service.book(USER, event.id, { tickets })).rejects.toMatchObject({ status: 400 });
      expect(await seatsOf(event.id)).toBe(5);
    });

    it('rejects more tickets than seats available without changing seats', async () => {
      const event = await createEvent({ seatsAvailable: 3 });

      await expect(service.book(USER, event.id, { tickets: 4 })).rejects.toMatchObject({
        status: 409,
        code: 'NOT_ENOUGH_SEATS',
        message: 'Only 3 seats available',
      });
      expect(await seatsOf(event.id)).toBe(3);
    });

    it('rejects booking a sold-out event', async () => {
      const event = await createEvent({ seatsAvailable: 0 });
      await expect(service.book(USER, event.id, { tickets: 1 })).rejects.toMatchObject({
        code: 'SOLD_OUT',
      });
    });

    it('rejects booking an event that has already started', async () => {
      const event = await createEvent({ dateTime: inDays(-1) });

      await expect(service.book(USER, event.id, { tickets: 1 })).rejects.toMatchObject({
        status: 409,
        code: 'EVENT_STARTED',
      });
      expect(await seatsOf(event.id)).toBe(5);
    });

    it('treats an event starting right now as started', async () => {
      const event = await createEvent({ dateTime: FIXED_NOW });
      await expect(service.book(USER, event.id, { tickets: 1 })).rejects.toMatchObject({ code: 'EVENT_STARTED' });
    });

    it('returns 404 for an unknown event', async () => {
      await expect(service.book(USER, 'missing', { tickets: 1 })).rejects.toMatchObject({ status: 404 });
    });

    it('never oversells when bookings race for the last seats', async () => {
      const event = await createEvent({ seatsAvailable: 3 });

      const results = await Promise.allSettled([
        service.book(USER, event.id, { tickets: 2 }),
        service.book(OTHER_USER, event.id, { tickets: 2 }),
      ]);

      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(await seatsOf(event.id)).toBe(1);
    });
  });

  describe('listForUser', () => {
    it("returns only the user's own bookings, newest first", async () => {
      const event = await createEvent({ seatsAvailable: 10 });
      await service.book(USER, event.id, { tickets: 1 });
      now = new Date(FIXED_NOW.getTime() + 60_000);
      await service.book(USER, event.id, { tickets: 3 });
      await service.book(OTHER_USER, event.id, { tickets: 2 });

      const mine = await service.listForUser(USER);

      expect(mine.map((b) => b.tickets)).toEqual([3, 1]);
    });
  });

  describe('cancel', () => {
    it('marks the booking cancelled and returns its tickets to the event', async () => {
      const event = await createEvent({ seatsAvailable: 5 });
      const booking = await service.book(USER, event.id, { tickets: 2 });

      const cancelled = await service.cancel(USER, booking.id);

      expect(cancelled).toMatchObject({ status: 'cancelled', cancelledAt: FIXED_NOW });
      expect(await seatsOf(event.id)).toBe(5);
    });

    it('forbids cancelling somebody else’s booking', async () => {
      const event = await createEvent();
      const booking = await service.book(USER, event.id, { tickets: 2 });

      await expect(service.cancel(OTHER_USER, booking.id)).rejects.toMatchObject({ status: 403 });
      expect(await seatsOf(event.id)).toBe(3);
    });

    it('rejects cancelling twice and does not return seats twice', async () => {
      const event = await createEvent({ seatsAvailable: 5 });
      const booking = await service.book(USER, event.id, { tickets: 2 });
      await service.cancel(USER, booking.id);

      await expect(service.cancel(USER, booking.id)).rejects.toMatchObject({
        status: 409,
        code: 'ALREADY_CANCELLED',
      });
      expect(await seatsOf(event.id)).toBe(5);
    });

    it('rejects cancelling once the event has started', async () => {
      const event = await createEvent({ dateTime: inDays(1) });
      const booking = await service.book(USER, event.id, { tickets: 2 });
      now = inDays(2);

      await expect(service.cancel(USER, booking.id)).rejects.toMatchObject({
        status: 409,
        code: 'EVENT_STARTED',
      });
      expect(await seatsOf(event.id)).toBe(3);
    });

    it('uses the current event time if the event was rescheduled', async () => {
      const event = await createEvent({ dateTime: inDays(10) });
      const booking = await service.book(USER, event.id, { tickets: 1 });
      await events.update(event.id, { dateTime: inDays(-1) });

      await expect(service.cancel(USER, booking.id)).rejects.toMatchObject({ code: 'EVENT_STARTED' });
    });

    it('rejects cancelling a booking whose event was deleted', async () => {
      const event = await createEvent();
      const booking = await service.book(USER, event.id, { tickets: 1 });
      await events.delete(event.id);

      await expect(service.cancel(USER, booking.id)).rejects.toMatchObject({ code: 'EVENT_UNAVAILABLE' });
    });

    it('returns 404 for an unknown booking', async () => {
      await expect(service.cancel(USER, 'missing')).rejects.toMatchObject({ status: 404 });
    });

    it('only one of two simultaneous cancellations succeeds', async () => {
      const event = await createEvent({ seatsAvailable: 5 });
      const booking = await service.book(USER, event.id, { tickets: 2 });

      const results = await Promise.allSettled([service.cancel(USER, booking.id), service.cancel(USER, booking.id)]);

      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(await seatsOf(event.id)).toBe(5);
    });
  });
});

describe('BookingService resilience', () => {
  it('returns reserved seats if the booking cannot be stored', async () => {
    const events = new InMemoryEventRepository();
    const bookings = new InMemoryBookingRepository();
    jest.spyOn(bookings, 'create').mockRejectedValueOnce(new Error('database unavailable'));
    const service = new BookingService(events, bookings, () => FIXED_NOW);
    const event = await events.create({
      code: 'RESILIENT',
      name: 'Resilience Test',
      venue: 'Lab',
      category: 'conference',
      dateTime: inDays(3),
      ticketPrice: 100,
      seatsAvailable: 4,
    });

    await expect(service.book('user-1', event.id, { tickets: 3 })).rejects.toThrow('database unavailable');
    expect((await events.findById(event.id))?.seatsAvailable).toBe(4);
  });

  it('reports the latest seat count when seats vanish between check and reservation', async () => {
    const events = new InMemoryEventRepository();
    const service = new BookingService(events, new InMemoryBookingRepository(), () => FIXED_NOW);
    const event = await events.create({
      code: 'RACE-2',
      name: 'Race',
      venue: 'Lab',
      category: 'conference',
      dateTime: inDays(3),
      ticketPrice: 100,
      seatsAvailable: 4,
    });
    jest.spyOn(events, 'reserveSeats').mockImplementationOnce(async () => {
      await events.update(event.id, { seatsAvailable: 1 });
      return null;
    });

    await expect(service.book('user-1', event.id, { tickets: 3 })).rejects.toMatchObject({
      code: 'NOT_ENOUGH_SEATS',
      message: 'Only 1 seat available',
    });
  });
});
