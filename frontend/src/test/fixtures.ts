import type { Booking, EventItem } from '../api/types';

export const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

export const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'evt-1',
  code: 'ARIJIT-MUM',
  name: 'Arijit Singh Live',
  venue: 'DY Patil Stadium, Mumbai',
  category: 'concert',
  dateTime: inDays(10),
  ticketPrice: 2500,
  seatsAvailable: 42,
  ...overrides,
});

export const makeBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 'bk-1',
  eventId: 'evt-1',
  event: { code: 'ARIJIT-MUM', name: 'Arijit Singh Live', venue: 'DY Patil Stadium, Mumbai', dateTime: inDays(10) },
  tickets: 2,
  unitPrice: 2500,
  totalPrice: 5000,
  bookedAt: inDays(-1),
  status: 'confirmed',
  ...overrides,
});
