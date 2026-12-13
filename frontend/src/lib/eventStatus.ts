import type { Booking, EventItem } from '../api/types';

export type Availability = { bookable: true; reason?: undefined } | { bookable: false; reason: string };

const hasStarted = (dateTime: string, now: Date) => new Date(dateTime).getTime() <= now.getTime();

/**
 * Mirrors the server's booking rules so the UI can disable the Book button
 * up front. The server remains the source of truth.
 */
export function bookingAvailability(event: EventItem, now: Date = new Date()): Availability {
  if (hasStarted(event.dateTime, now)) return { bookable: false, reason: 'Already started' };
  if (event.seatsAvailable <= 0) return { bookable: false, reason: 'Sold out' };
  return { bookable: true };
}

/** A booking can be cancelled while it is confirmed and its event has not started. */
export function canCancelBooking(booking: Booking, now: Date = new Date()): boolean {
  return booking.status === 'confirmed' && !hasStarted(booking.event.dateTime, now);
}
