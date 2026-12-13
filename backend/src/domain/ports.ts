/**
 * Ports (interfaces) the services depend on. Concrete adapters live in
 * src/infrastructure; tests use in-memory fakes. This keeps services
 * open for extension and closed for modification (Dependency Inversion).
 */
import type {
  Booking,
  Event,
  EventChanges,
  EventSearchCriteria,
  NewBooking,
  NewEvent,
  Role,
  User,
} from './models';

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  create(user: { name: string; email: string; passwordHash: string; role: Role }): Promise<User>;
}

export interface EventRepository {
  create(event: NewEvent): Promise<Event>;
  findById(id: string): Promise<Event | null>;
  findByCode(code: string): Promise<Event | null>;
  update(id: string, changes: EventChanges): Promise<Event | null>;
  delete(id: string): Promise<boolean>;
  /** Events whose date/time is after `now`, soonest first. */
  findUpcoming(now: Date): Promise<Event[]>;
  search(criteria: EventSearchCriteria): Promise<Event[]>;
  /**
   * Atomically decrement seats if (and only if) at least `tickets` seats
   * remain and the event has not started. Returns the updated event, or
   * null if the reservation could not be made.
   */
  reserveSeats(id: string, tickets: number, now: Date): Promise<Event | null>;
  /** Atomically increment seats. Returns the updated event or null if missing. */
  releaseSeats(id: string, seats: number): Promise<Event | null>;
}

export interface BookingRepository {
  create(booking: NewBooking): Promise<Booking>;
  findById(id: string): Promise<Booking | null>;
  findByUser(userId: string): Promise<Booking[]>;
  /**
   * Atomically move a confirmed booking to cancelled. Returns the
   * updated booking, or null if it was not in the confirmed state.
   */
  markCancelled(id: string, at: Date): Promise<Booking | null>;
}

export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  compare(plain: string, hash: string): Promise<boolean>;
}

export interface TokenPayload {
  sub: string;
  role: Role;
}

export interface TokenService {
  sign(payload: TokenPayload): string;
  verify(token: string): TokenPayload;
}

/** Injected source of "now", so time-based rules are testable. */
export type Clock = () => Date;
