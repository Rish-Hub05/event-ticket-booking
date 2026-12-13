import type { Booking, BookingStatus, NewBooking } from '../../domain/models';
import type { BookingRepository } from '../../domain/ports';
import { isValidId } from './helpers';
import { BookingModel, type BookingDoc } from './models';

const toBooking = (doc: BookingDoc): Booking => ({
  id: String(doc._id),
  userId: String(doc.userId),
  eventId: String(doc.eventId),
  event: {
    code: doc.event.code,
    name: doc.event.name,
    venue: doc.event.venue,
    dateTime: doc.event.dateTime,
  },
  tickets: doc.tickets,
  unitPrice: doc.unitPrice,
  totalPrice: doc.totalPrice,
  bookedAt: doc.bookedAt,
  status: doc.status as BookingStatus,
  ...(doc.cancelledAt ? { cancelledAt: doc.cancelledAt } : {}),
});

export class MongoBookingRepository implements BookingRepository {
  async create(input: NewBooking) {
    const doc = await BookingModel.create(input);
    return toBooking(doc.toObject() as BookingDoc);
  }

  async findById(id: string) {
    if (!isValidId(id)) return null;
    const doc = await BookingModel.findById(id).lean<BookingDoc>();
    return doc ? toBooking(doc) : null;
  }

  async findByUser(userId: string) {
    if (!isValidId(userId)) return [];
    const docs = await BookingModel.find({ userId }).sort({ bookedAt: -1 }).lean<BookingDoc[]>();
    return docs.map(toBooking);
  }

  /** Conditional update so a booking can only ever move confirmed -> cancelled once. */
  async markCancelled(id: string, at: Date) {
    if (!isValidId(id)) return null;
    const doc = await BookingModel.findOneAndUpdate(
      { _id: id, status: 'confirmed' },
      { $set: { status: 'cancelled', cancelledAt: at } },
      { returnDocument: 'after' },
    ).lean<BookingDoc>();
    return doc ? toBooking(doc) : null;
  }
}
