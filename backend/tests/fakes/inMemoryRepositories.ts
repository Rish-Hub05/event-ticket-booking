/**
 * In-memory test doubles for the repository ports. They mirror the
 * contract of the Mongo adapters (including atomic seat reservation)
 * so services and HTTP routes can be tested quickly and deterministically.
 * They are used only by tests; the running app always uses MongoDB.
 */
import { randomUUID } from 'crypto';
import type { BookingRepository, EventRepository, UserRepository } from '../../src/domain/ports';
import type {
  Booking,
  Event,
  EventChanges,
  EventSearchCriteria,
  NewBooking,
  NewEvent,
  Role,
  User,
} from '../../src/domain/models';

const clone = <T>(value: T): T => structuredClone(value);

export class InMemoryUserRepository implements UserRepository {
  private readonly users = new Map<string, User>();

  async findByEmail(email: string) {
    const found = [...this.users.values()].find((u) => u.email === email.toLowerCase());
    return found ? clone(found) : null;
  }

  async findById(id: string) {
    const found = this.users.get(id);
    return found ? clone(found) : null;
  }

  async create(input: { name: string; email: string; passwordHash: string; role: Role }) {
    const user: User = { ...input, email: input.email.toLowerCase(), id: randomUUID(), createdAt: new Date() };
    this.users.set(user.id, user);
    return clone(user);
  }
}

const includesIgnoreCase = (haystack: string, needle?: string) =>
  needle === undefined || haystack.toLowerCase().includes(needle.toLowerCase());

export class InMemoryEventRepository implements EventRepository {
  private readonly events = new Map<string, Event>();

  async create(input: NewEvent) {
    const now = new Date();
    const event: Event = { ...clone(input), id: randomUUID(), createdAt: now, updatedAt: now };
    this.events.set(event.id, event);
    return clone(event);
  }

  async findById(id: string) {
    const found = this.events.get(id);
    return found ? clone(found) : null;
  }

  async findByCode(code: string) {
    const found = [...this.events.values()].find((e) => e.code === code);
    return found ? clone(found) : null;
  }

  async update(id: string, changes: EventChanges) {
    const existing = this.events.get(id);
    if (!existing) return null;
    Object.assign(existing, clone(changes), { updatedAt: new Date() });
    return clone(existing);
  }

  async delete(id: string) {
    return this.events.delete(id);
  }

  async findUpcoming(now: Date) {
    return this.sorted([...this.events.values()].filter((e) => e.dateTime > now));
  }

  async search(c: EventSearchCriteria) {
    return this.sorted(
      [...this.events.values()].filter(
        (e) =>
          includesIgnoreCase(e.name, c.name) &&
          includesIgnoreCase(e.venue, c.venue) &&
          (c.category === undefined || e.category === c.category) &&
          (c.from === undefined || e.dateTime >= c.from) &&
          (c.to === undefined || e.dateTime <= c.to) &&
          (c.minPrice === undefined || e.ticketPrice >= c.minPrice) &&
          (c.maxPrice === undefined || e.ticketPrice <= c.maxPrice),
      ),
    );
  }

  async reserveSeats(id: string, tickets: number, now: Date) {
    const event = this.events.get(id);
    if (!event || event.seatsAvailable < tickets || event.dateTime <= now) return null;
    event.seatsAvailable -= tickets;
    return clone(event);
  }

  async releaseSeats(id: string, seats: number) {
    const event = this.events.get(id);
    if (!event) return null;
    event.seatsAvailable += seats;
    return clone(event);
  }

  private sorted(events: Event[]) {
    return events.sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime()).map(clone);
  }
}

export class InMemoryBookingRepository implements BookingRepository {
  private readonly bookings = new Map<string, Booking>();

  async create(input: NewBooking) {
    const booking: Booking = { ...clone(input), id: randomUUID() };
    this.bookings.set(booking.id, booking);
    return clone(booking);
  }

  async findById(id: string) {
    const found = this.bookings.get(id);
    return found ? clone(found) : null;
  }

  async findByUser(userId: string) {
    return [...this.bookings.values()]
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime())
      .map(clone);
  }

  async markCancelled(id: string, at: Date) {
    const booking = this.bookings.get(id);
    if (!booking || booking.status !== 'confirmed') return null;
    booking.status = 'cancelled';
    booking.cancelledAt = at;
    return clone(booking);
  }
}
