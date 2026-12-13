import type { Event } from '../domain/models';
import type { Clock, EventRepository } from '../domain/ports';

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly now: Clock,
  ) {}

  async create(_input: unknown): Promise<Event> {
    throw new Error('Not implemented');
  }

  async update(_id: string, _input: unknown): Promise<Event> {
    throw new Error('Not implemented');
  }

  async delete(_id: string): Promise<void> {
    throw new Error('Not implemented');
  }

  async listUpcoming(): Promise<Event[]> {
    throw new Error('Not implemented');
  }

  async search(_query: unknown): Promise<Event[]> {
    throw new Error('Not implemented');
  }

  async addSeats(_id: string, _input: unknown): Promise<Event> {
    throw new Error('Not implemented');
  }
}
