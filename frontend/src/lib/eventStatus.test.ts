import { bookingAvailability, canCancelBooking } from './eventStatus';
import type { Booking, EventItem } from '../api/types';

const NOW = new Date('2027-03-01T12:00:00Z');

const event = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'e1',
  code: 'E1',
  name: 'Show',
  venue: 'Hall',
  category: 'concert',
  dateTime: '2027-03-10T18:00:00Z',
  ticketPrice: 500,
  seatsAvailable: 10,
  ...overrides,
});

describe('bookingAvailability', () => {
  it('is bookable when seats remain and the event is in the future', () => {
    expect(bookingAvailability(event(), NOW)).toEqual({ bookable: true });
  });

  it('is not bookable when sold out', () => {
    expect(bookingAvailability(event({ seatsAvailable: 0 }), NOW)).toEqual({ bookable: false, reason: 'Sold out' });
  });

  it('is not bookable once the event has started', () => {
    expect(bookingAvailability(event({ dateTime: '2027-03-01T12:00:00Z' }), NOW)).toEqual({
      bookable: false,
      reason: 'Already started',
    });
  });

  it('reports "started" ahead of "sold out"', () => {
    expect(bookingAvailability(event({ seatsAvailable: 0, dateTime: '2027-02-01T00:00:00Z' }), NOW).reason).toBe(
      'Already started',
    );
  });
});

describe('canCancelBooking', () => {
  const booking = (overrides: Partial<Booking> = {}): Booking => ({
    id: 'b1',
    eventId: 'e1',
    event: { code: 'E1', name: 'Show', venue: 'Hall', dateTime: '2027-03-10T18:00:00Z' },
    tickets: 2,
    unitPrice: 500,
    totalPrice: 1000,
    bookedAt: '2027-02-01T00:00:00Z',
    status: 'confirmed',
    ...overrides,
  });

  it('allows cancelling a confirmed booking before the event', () => {
    expect(canCancelBooking(booking(), NOW)).toBe(true);
  });

  it('does not allow cancelling a cancelled booking', () => {
    expect(canCancelBooking(booking({ status: 'cancelled' }), NOW)).toBe(false);
  });

  it('does not allow cancelling after the event starts', () => {
    expect(canCancelBooking(booking({ event: { ...booking().event, dateTime: '2027-02-28T00:00:00Z' } }), NOW)).toBe(false);
  });
});
