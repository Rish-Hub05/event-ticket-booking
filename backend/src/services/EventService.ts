import { ConflictError, NotFoundError } from '../domain/errors';
import type { Event } from '../domain/models';
import type { Clock, EventRepository } from '../domain/ports';
import { addSeatsSchema, eventSchema, eventSearchSchema, eventUpdateSchema, parseInput } from '../domain/validation';

/** Event catalogue use cases: admin management plus browsing and search. */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly now: Clock,
  ) {}

  async create(input: unknown): Promise<Event> {
    const data = parseInput(eventSchema, input);
    await this.assertCodeAvailable(data.code);
    return this.events.create(data);
  }

  async update(id: string, input: unknown): Promise<Event> {
    const changes = parseInput(eventUpdateSchema, input);
    await this.getById(id);
    if (changes.code) await this.assertCodeAvailable(changes.code, id);

    const updated = await this.events.update(id, changes);
    if (!updated) throw this.notFound();
    return updated;
  }

  async delete(id: string): Promise<void> {
    const deleted = await this.events.delete(id);
    if (!deleted) throw this.notFound();
  }

  async getById(id: string): Promise<Event> {
    const event = await this.events.findById(id);
    if (!event) throw this.notFound();
    return event;
  }

  /** Events that have not started yet, soonest first. */
  listUpcoming(): Promise<Event[]> {
    return this.events.findUpcoming(this.now());
  }

  async search(query: unknown): Promise<Event[]> {
    return this.events.search(parseInput(eventSearchSchema, query));
  }

  async addSeats(id: string, input: unknown): Promise<Event> {
    const { seats } = parseInput(addSeatsSchema, input);
    const updated = await this.events.releaseSeats(id, seats);
    if (!updated) throw this.notFound();
    return updated;
  }

  /** Reject codes already used by a different event (the event being updated may keep its own). */
  private async assertCodeAvailable(code: string, exceptEventId?: string) {
    const holder = await this.events.findByCode(code);
    if (holder && holder.id !== exceptEventId) {
      throw new ConflictError('EVENT_CODE_TAKEN', `An event with code "${code}" already exists`);
    }
  }

  private notFound() {
    return new NotFoundError('Event not found');
  }
}
