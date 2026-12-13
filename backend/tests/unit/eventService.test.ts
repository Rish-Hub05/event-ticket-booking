import { EventService } from '../../src/services/EventService';
import { InMemoryEventRepository } from '../fakes/inMemoryRepositories';
import { FIXED_NOW, anEventInput, inDays } from '../helpers/builders';

describe('EventService', () => {
  let events: InMemoryEventRepository;
  let service: EventService;

  beforeEach(() => {
    events = new InMemoryEventRepository();
    service = new EventService(events, () => FIXED_NOW);
  });

  describe('create', () => {
    it('stores an event with all required fields and a unique id', async () => {
      const input = anEventInput({ code: 'cp-2027' });
      const created = await service.create(input);

      expect(created.id).toEqual(expect.any(String));
      expect(created).toMatchObject({
        code: 'CP-2027',
        name: input.name,
        venue: input.venue,
        category: 'concert',
        ticketPrice: 2500,
        seatsAvailable: 100,
      });
      expect(created.dateTime).toEqual(new Date(input.dateTime as string));
    });

    it('rejects a duplicate event code with a clear error', async () => {
      await service.create(anEventInput({ code: 'DUP-1' }));

      await expect(service.create(anEventInput({ code: ' dup-1 ' }))).rejects.toMatchObject({
        status: 409,
        code: 'EVENT_CODE_TAKEN',
        message: 'An event with code "DUP-1" already exists',
      });
    });

    it.each([
      ['missing name', { name: '' }],
      ['unknown category', { category: 'circus' }],
      ['negative price', { ticketPrice: -1 }],
      ['fractional seats', { seatsAvailable: 10.5 }],
      ['negative seats', { seatsAvailable: -3 }],
      ['invalid date', { dateTime: 'next friday' }],
    ])('rejects %s', async (_label, override) => {
      await expect(service.create(anEventInput(override))).rejects.toMatchObject({ status: 400 });
    });
  });

  describe('update', () => {
    it('changes only the provided fields', async () => {
      const event = await service.create(anEventInput({ code: 'UPD-1', ticketPrice: 1000 }));

      const updated = await service.update(event.id, { ticketPrice: 1500, venue: 'NSCI Dome' });

      expect(updated).toMatchObject({ code: 'UPD-1', ticketPrice: 1500, venue: 'NSCI Dome', name: event.name });
    });

    it('allows keeping the same code', async () => {
      const event = await service.create(anEventInput({ code: 'SAME-1' }));
      await expect(service.update(event.id, { code: 'SAME-1', name: 'Renamed' })).resolves.toMatchObject({
        name: 'Renamed',
      });
    });

    it("rejects changing the code to another event's code", async () => {
      await service.create(anEventInput({ code: 'TAKEN-1' }));
      const event = await service.create(anEventInput({ code: 'MINE-1' }));

      await expect(service.update(event.id, { code: 'taken-1' })).rejects.toMatchObject({
        status: 409,
        code: 'EVENT_CODE_TAKEN',
      });
      await expect(events.findById(event.id)).resolves.toMatchObject({ code: 'MINE-1' });
    });

    it('rejects an empty update', async () => {
      const event = await service.create(anEventInput());
      await expect(service.update(event.id, {})).rejects.toMatchObject({ status: 400 });
    });

    it('returns 404 for an unknown event', async () => {
      await expect(service.update('missing', { name: 'x' })).rejects.toMatchObject({ status: 404 });
    });
  });

  describe('delete', () => {
    it('removes the event', async () => {
      const event = await service.create(anEventInput());
      await service.delete(event.id);
      await expect(events.findById(event.id)).resolves.toBeNull();
    });

    it('returns 404 for an unknown event', async () => {
      await expect(service.delete('missing')).rejects.toMatchObject({ status: 404 });
    });
  });

  describe('listUpcoming', () => {
    it('returns only events that have not started, soonest first', async () => {
      await service.create(anEventInput({ name: 'Past', dateTime: inDays(-1).toISOString() }));
      await service.create(anEventInput({ name: 'Later', dateTime: inDays(20).toISOString() }));
      await service.create(anEventInput({ name: 'Sooner', dateTime: inDays(2).toISOString() }));

      const upcoming = await service.listUpcoming();

      expect(upcoming.map((e) => e.name)).toEqual(['Sooner', 'Later']);
    });
  });

  describe('search', () => {
    beforeEach(async () => {
      await service.create(
        anEventInput({ name: 'Jazz Night', venue: 'Blue Frog, Pune', category: 'concert', ticketPrice: 800, dateTime: inDays(5).toISOString() }),
      );
      await service.create(
        anEventInput({ name: 'React India', venue: 'Goa Convention Centre', category: 'conference', ticketPrice: 6000, dateTime: inDays(40).toISOString() }),
      );
      await service.create(
        anEventInput({ name: 'IPL Final', venue: 'Wankhede, Mumbai', category: 'sports', ticketPrice: 3000, dateTime: inDays(60).toISOString() }),
      );
    });

    const names = async (query: Record<string, string>) => (await service.search(query)).map((e) => e.name);

    it('matches name case-insensitively and partially', async () => {
      expect(await names({ name: 'jazz' })).toEqual(['Jazz Night']);
    });

    it('filters by venue', async () => {
      expect(await names({ venue: 'mumbai' })).toEqual(['IPL Final']);
    });

    it('filters by category', async () => {
      expect(await names({ category: 'conference' })).toEqual(['React India']);
    });

    it('filters by date range', async () => {
      expect(await names({ from: inDays(10).toISOString(), to: inDays(50).toISOString() })).toEqual(['React India']);
    });

    it('filters by price range', async () => {
      expect(await names({ minPrice: '1000', maxPrice: '5000' })).toEqual(['IPL Final']);
    });

    it('combines filters', async () => {
      expect(await names({ category: 'concert', maxPrice: '500' })).toEqual([]);
    });

    it('returns everything when no filters are given', async () => {
      expect(await names({})).toHaveLength(3);
    });

    it.each([
      ['an inverted price range', { minPrice: '500', maxPrice: '100' }],
      ['an inverted date range', { from: inDays(10).toISOString(), to: inDays(1).toISOString() }],
      ['a non-numeric price', { minPrice: 'cheap' }],
      ['an unknown category', { category: 'opera-ish' }],
    ])('rejects %s', async (_label, query) => {
      await expect(service.search(query)).rejects.toMatchObject({ status: 400 });
    });
  });

  describe('addSeats', () => {
    it('increases seats available', async () => {
      const event = await service.create(anEventInput({ seatsAvailable: 10 }));
      await expect(service.addSeats(event.id, { seats: 50 })).resolves.toMatchObject({ seatsAvailable: 60 });
    });

    it.each([0, -5, 2.5, '10'])('rejects %p seats', async (seats) => {
      const event = await service.create(anEventInput({ seatsAvailable: 10 }));
      await expect(service.addSeats(event.id, { seats })).rejects.toMatchObject({ status: 400 });
      await expect(events.findById(event.id)).resolves.toMatchObject({ seatsAvailable: 10 });
    });

    it('returns 404 for an unknown event', async () => {
      await expect(service.addSeats('missing', { seats: 5 })).rejects.toMatchObject({ status: 404 });
    });
  });
});
