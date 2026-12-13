/**
 * Core domain types. These are plain data shapes, independent of
 * Express or Mongoose, so services can be tested without either.
 */

export type Role = 'user' | 'admin';

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'comedy', 'festival'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export type BookingStatus = 'confirmed' | 'cancelled';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: Date;
}

/** A user as exposed by the API: never includes the password hash. */
export type PublicUser = Omit<User, 'passwordHash'>;

export interface Event {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type NewEvent = Omit<Event, 'id' | 'createdAt' | 'updatedAt'>;
export type EventChanges = Partial<NewEvent>;

/**
 * Snapshot of the event taken at booking time, so a booking stays readable
 * even if the event is later renamed or deleted.
 */
export interface BookedEventSnapshot {
  code: string;
  name: string;
  venue: string;
  dateTime: Date;
}

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  event: BookedEventSnapshot;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
  cancelledAt?: Date;
}

export type NewBooking = Omit<Booking, 'id' | 'cancelledAt'>;

export interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: Date;
  to?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export const toPublicUser = ({ passwordHash: _hash, ...rest }: User): PublicUser => rest;

/** An event counts as started from its scheduled date/time onwards. */
export const hasEventStarted = (event: Pick<Event, 'dateTime'>, now: Date) =>
  event.dateTime.getTime() <= now.getTime();
