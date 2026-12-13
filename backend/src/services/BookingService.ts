import type { Booking } from '../domain/models';
import type { BookingRepository, Clock, EventRepository } from '../domain/ports';

export class BookingService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly now: Clock,
  ) {}

  async book(_userId: string, _eventId: string, _input: unknown): Promise<Booking> {
    throw new Error('Not implemented');
  }

  async listForUser(_userId: string): Promise<Booking[]> {
    throw new Error('Not implemented');
  }

  async cancel(_userId: string, _bookingId: string): Promise<Booking> {
    throw new Error('Not implemented');
  }
}
