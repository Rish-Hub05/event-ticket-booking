import type { Booking, EventItem } from '../api/types';

export type Availability = { bookable: true; reason?: undefined } | { bookable: false; reason: string };

export function bookingAvailability(_event: EventItem, _now: Date = new Date()): Availability {
  throw new Error('Not implemented');
}

export function canCancelBooking(_booking: Booking, _now: Date = new Date()): boolean {
  throw new Error('Not implemented');
}
