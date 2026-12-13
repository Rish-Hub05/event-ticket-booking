import request from 'supertest';
import { bearer, createTestApp } from '../helpers/testApp';
import { anEventInput, inDays } from '../helpers/builders';

describe('Events API', () => {
  let ctx: ReturnType<typeof createTestApp>;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestApp();
    adminToken = await ctx.createAdmin();
    userToken = await ctx.registerUser();
  });

  const createEvent = (overrides: Record<string, unknown> = {}) =>
    request(ctx.app).post('/api/events').set(bearer(adminToken)).send(anEventInput(overrides));

  describe('POST /api/events', () => {
    it('lets an admin create an event', async () => {
      const res = await createEvent({ code: 'new-1' });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({ id: expect.any(String), code: 'NEW-1', seatsAvailable: 100 });
    });

    it('forbids regular users', async () => {
      const res = await request(ctx.app).post('/api/events').set(bearer(userToken)).send(anEventInput());
      expect(res.status).toBe(403);
    });

    it('rejects a duplicate code with 409', async () => {
      await createEvent({ code: 'SAME' });
      const res = await createEvent({ code: 'SAME' });

      expect(res.status).toBe(409);
      expect(res.body.error).toEqual({ code: 'EVENT_CODE_TAKEN', message: 'An event with code "SAME" already exists' });
    });
  });

  describe('GET /api/events', () => {
    it('lists upcoming events for any signed-in user', async () => {
      await createEvent({ name: 'Old Show', dateTime: inDays(-3).toISOString() });
      await createEvent({ name: 'New Show', dateTime: inDays(3).toISOString() });

      const res = await request(ctx.app).get('/api/events').set(bearer(userToken));

      expect(res.status).toBe(200);
      expect(res.body.events.map((e: { name: string }) => e.name)).toEqual(['New Show']);
    });
  });

  describe('GET /api/events/search', () => {
    it('filters using query parameters', async () => {
      await createEvent({ name: 'Comedy Night', category: 'comedy', ticketPrice: 499 });
      await createEvent({ name: 'Tech Summit', category: 'conference', ticketPrice: 4999 });

      const res = await request(ctx.app)
        .get('/api/events/search')
        .query({ category: 'comedy', maxPrice: '1000' })
        .set(bearer(userToken));

      expect(res.status).toBe(200);
      expect(res.body.events.map((e: { name: string }) => e.name)).toEqual(['Comedy Night']);
    });

    it('returns 400 for invalid filters', async () => {
      const res = await request(ctx.app).get('/api/events/search').query({ minPrice: 'abc' }).set(bearer(userToken));
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events/:id', () => {
    it('returns a single event', async () => {
      const { body } = await createEvent({ name: 'Single' });
      const res = await request(ctx.app).get(`/api/events/${body.event.id}`).set(bearer(userToken));

      expect(res.status).toBe(200);
      expect(res.body.event.name).toBe('Single');
    });

    it('returns 404 for an unknown id', async () => {
      const res = await request(ctx.app).get('/api/events/unknown').set(bearer(userToken));
      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('lets an admin update an event', async () => {
      const { body } = await createEvent();
      const res = await request(ctx.app)
        .put(`/api/events/${body.event.id}`)
        .set(bearer(adminToken))
        .send({ name: 'Updated Name' });

      expect(res.status).toBe(200);
      expect(res.body.event.name).toBe('Updated Name');
    });

    it('forbids regular users', async () => {
      const { body } = await createEvent();
      const res = await request(ctx.app).put(`/api/events/${body.event.id}`).set(bearer(userToken)).send({ name: 'x' });
      expect(res.status).toBe(403);
    });

    it('rejects taking another event’s code', async () => {
      await createEvent({ code: 'FIRST' });
      const { body } = await createEvent({ code: 'SECOND' });
      const res = await request(ctx.app).put(`/api/events/${body.event.id}`).set(bearer(adminToken)).send({ code: 'FIRST' });

      expect(res.status).toBe(409);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('lets an admin delete an event', async () => {
      const { body } = await createEvent();
      const res = await request(ctx.app).delete(`/api/events/${body.event.id}`).set(bearer(adminToken));

      expect(res.status).toBe(204);
      const after = await request(ctx.app).get(`/api/events/${body.event.id}`).set(bearer(adminToken));
      expect(after.status).toBe(404);
    });

    it('forbids regular users', async () => {
      const { body } = await createEvent();
      const res = await request(ctx.app).delete(`/api/events/${body.event.id}`).set(bearer(userToken));
      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('lets an admin add seats', async () => {
      const { body } = await createEvent({ seatsAvailable: 10 });
      const res = await request(ctx.app)
        .post(`/api/events/${body.event.id}/add-seats`)
        .set(bearer(adminToken))
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.event.seatsAvailable).toBe(60);
    });

    it('forbids regular users', async () => {
      const { body } = await createEvent();
      const res = await request(ctx.app).post(`/api/events/${body.event.id}/add-seats`).set(bearer(userToken)).send({ seats: 5 });
      expect(res.status).toBe(403);
    });

    it('rejects an invalid seat count', async () => {
      const { body } = await createEvent();
      const res = await request(ctx.app).post(`/api/events/${body.event.id}/add-seats`).set(bearer(adminToken)).send({ seats: 0 });
      expect(res.status).toBe(400);
    });
  });
});
