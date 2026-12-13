import { ConflictError, ForbiddenError, NotFoundError } from '../domain/errors';
import type { Booking, Event } from '../domain/models';
import type { BookingRepository, Clock, EventRepository } from '../domain/ports';
import { bookTicketsSchema, parseInput } from '../domain/validation';

const hasStarted = (event: Event, now: Date) => event.dateTime.getTime() <= now.getTime();

/** Ticket booking and cancellation. */
export class BookingService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly now: Clock,
  ) {}

  /**
   * Book tickets for an event. Seats are reserved with an atomic
   * conditional update, so concurrent requests can never oversell.
   */
  async book(userId: string, eventId: string, input: unknown): Promise<Booking> {
    const { tickets } = parseInput(bookTicketsSchema, input);
    const now = this.now();

    const event = await this.events.findById(eventId);
    if (!event) throw new NotFoundError('Event not found');
    this.assertBookable(event, tickets, now);

    const reserved = await this.events.reserveSeats(eventId, tickets, now);
    if (!reserved) {
      // Someone else took the seats (or the event changed) between our read and write.
      const latest = await this.events.findById(eventId);
      if (!latest) throw new NotFoundError('Event not found');
      this.assertBookable(latest, tickets, now);
      throw new ConflictError('NOT_ENOUGH_SEATS', 'Seats are no longer available, please try again');
    }

    try {
      return await this.bookings.create({
        userId,
        eventId,
        event: { code: event.code, name: event.name, venue: event.venue, dateTime: event.dateTime },
        tickets,
        unitPrice: event.ticketPrice,
        totalPrice: event.ticketPrice * tickets,
        bookedAt: now,
        status: 'confirmed',
      });
    } catch (error) {
      // Compensate so seats are not lost if the booking could not be stored.
      await this.events.releaseSeats(eventId, tickets);
      throw error;
    }
  }

  listForUser(userId: string): Promise<Booking[]> {
    return this.bookings.findByUser(userId);
  }

  /** Cancel a confirmed booking before its event starts and return the seats. */
  async cancel(userId: string, bookingId: string): Promise<Booking> {
    const booking = await this.bookings.findById(bookingId);
    if (!booking) throw new NotFoundError('Booking not found');
    if (booking.userId !== userId) throw new ForbiddenError('You can only cancel your own bookings');
    if (booking.status === 'cancelled') throw this.alreadyCancelled();

    const now = this.now();
    const event = await this.events.findById(booking.eventId);
    if (!event) throw new ConflictError('EVENT_UNAVAILABLE', 'This event no longer exists, so the booking cannot be cancelled');
    if (hasStarted(event, now)) {
      throw new ConflictError('EVENT_STARTED', 'Bookings cannot be cancelled after the event has started');
    }

    // Atomic state transition guards against double cancellation races.
    const cancelled = await this.bookings.markCancelled(bookingId, now);
    if (!cancelled) throw this.alreadyCancelled();

    await this.events.releaseSeats(booking.eventId, booking.tickets);
    return cancelled;
  }

  private assertBookable(event: Event, tickets: number, now: Date) {
    if (hasStarted(event, now)) {
      throw new ConflictError('EVENT_STARTED', 'This event has already started and can no longer be booked');
    }
    if (event.seatsAvailable === 0) throw new ConflictError('SOLD_OUT', 'This event is sold out');
    if (tickets > event.seatsAvailable) {
      const seats = event.seatsAvailable === 1 ? 'seat' : 'seats';
      throw new ConflictError('NOT_ENOUGH_SEATS', `Only ${event.seatsAvailable} ${seats} available`);
    }
  }

  private alreadyCancelled() {
    return new ConflictError('ALREADY_CANCELLED', 'This booking has already been cancelled');
  }
}
