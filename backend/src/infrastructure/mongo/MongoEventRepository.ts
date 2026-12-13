import type { QueryFilter } from 'mongoose';
import { ConflictError } from '../../domain/errors';
import type { Event, EventCategory, EventChanges, EventSearchCriteria, NewEvent } from '../../domain/models';
import type { EventRepository } from '../../domain/ports';
import { escapeRegex, isDuplicateKeyError, isValidId } from './helpers';
import { EventModel, type EventDoc } from './models';

const toEvent = (doc: EventDoc): Event => ({
  id: String(doc._id),
  code: doc.code,
  name: doc.name,
  venue: doc.venue,
  category: doc.category as EventCategory,
  dateTime: doc.dateTime,
  ticketPrice: doc.ticketPrice,
  seatsAvailable: doc.seatsAvailable,
  ...(doc.description ? { description: doc.description } : {}),
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

const AFTER = { returnDocument: 'after' } as const;

/** The unique index is the last line of defence if two admins race to use the same code. */
const translateDuplicateCode = (error: unknown, code?: string): never => {
  if (isDuplicateKeyError(error)) {
    throw new ConflictError('EVENT_CODE_TAKEN', `An event with code "${code ?? ''}" already exists`);
  }
  throw error;
};

export class MongoEventRepository implements EventRepository {
  async create(input: NewEvent) {
    try {
      const doc = await EventModel.create(input);
      return toEvent(doc.toObject() as EventDoc);
    } catch (error) {
      return translateDuplicateCode(error, input.code);
    }
  }

  async findById(id: string) {
    if (!isValidId(id)) return null;
    const doc = await EventModel.findById(id).lean<EventDoc>();
    return doc ? toEvent(doc) : null;
  }

  async findByCode(code: string) {
    const doc = await EventModel.findOne({ code: code.toUpperCase() }).lean<EventDoc>();
    return doc ? toEvent(doc) : null;
  }

  async update(id: string, changes: EventChanges) {
    if (!isValidId(id)) return null;
    try {
      const doc = await EventModel.findByIdAndUpdate(id, { $set: changes }, { ...AFTER, runValidators: true }).lean<EventDoc>();
      return doc ? toEvent(doc) : null;
    } catch (error) {
      return translateDuplicateCode(error, changes.code);
    }
  }

  async delete(id: string) {
    if (!isValidId(id)) return false;
    const result = await EventModel.deleteOne({ _id: id });
    return result.deletedCount === 1;
  }

  async findUpcoming(now: Date) {
    const docs = await EventModel.find({ dateTime: { $gt: now } }).sort({ dateTime: 1 }).lean<EventDoc[]>();
    return docs.map(toEvent);
  }

  async search(criteria: EventSearchCriteria) {
    const filter: QueryFilter<EventDoc> = {};
    if (criteria.name) filter.name = { $regex: escapeRegex(criteria.name), $options: 'i' };
    if (criteria.venue) filter.venue = { $regex: escapeRegex(criteria.venue), $options: 'i' };
    if (criteria.category) filter.category = criteria.category;
    if (criteria.from || criteria.to) {
      filter.dateTime = {
        ...(criteria.from ? { $gte: criteria.from } : {}),
        ...(criteria.to ? { $lte: criteria.to } : {}),
      };
    }
    if (criteria.minPrice !== undefined || criteria.maxPrice !== undefined) {
      filter.ticketPrice = {
        ...(criteria.minPrice !== undefined ? { $gte: criteria.minPrice } : {}),
        ...(criteria.maxPrice !== undefined ? { $lte: criteria.maxPrice } : {}),
      };
    }
    const docs = await EventModel.find(filter).sort({ dateTime: 1 }).lean<EventDoc[]>();
    return docs.map(toEvent);
  }

  /** Single conditional update: MongoDB guarantees no two requests can take the same seats. */
  async reserveSeats(id: string, tickets: number, now: Date) {
    if (!isValidId(id)) return null;
    const doc = await EventModel.findOneAndUpdate(
      { _id: id, seatsAvailable: { $gte: tickets }, dateTime: { $gt: now } },
      { $inc: { seatsAvailable: -tickets } },
      AFTER,
    ).lean<EventDoc>();
    return doc ? toEvent(doc) : null;
  }

  async releaseSeats(id: string, seats: number) {
    if (!isValidId(id)) return null;
    const doc = await EventModel.findByIdAndUpdate(id, { $inc: { seatsAvailable: seats } }, AFTER).lean<EventDoc>();
    return doc ? toEvent(doc) : null;
  }
}
