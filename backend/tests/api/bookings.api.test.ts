import request from 'supertest';
import { bearer, createTestApp } from '../helpers/testApp';
import { anEventInput, inDays } from '../helpers/builders';

describe('Bookings API', () => {
  let ctx: ReturnType<typeof createTestApp>;
  let adminToken: string;
  let aliceToken: string;
  let bobToken: string;
  let eventId: string;

  beforeEach(async () => {
    ctx = createTestApp();
    adminToken = await ctx.createAdmin();
    aliceToken = await ctx.registerUser('alice@example.com');
    bobToken = await ctx.registerUser('bob@example.com');
    const res = await request(ctx.app)
      .post('/api/events')
      .set(bearer(adminToken))
      .send(anEventInput({ seatsAvailable: 5, ticketPrice: 750, dateTime: inDays(7).toISOString() }));
    eventId = res.body.event.id;
  });

  const book = (token: string, tickets: unknown, id = eventId) =>
    request(ctx.app).post(`/api/events/${id}/book`).set(bearer(token)).send({ tickets });
  const seats = async () =>
    (await request(ctx.app).get(`/api/events/${eventId}`).set(bearer(aliceToken))).body.event.seatsAvailable;

  describe('POST /api/events/:id/book', () => {
    it('books tickets and decreases seats', async () => {
      const res = await book(aliceToken, 2);

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({ tickets: 2, totalPrice: 1500, status: 'confirmed' });
      expect(await seats()).toBe(3);
    });

    it('requires authentication', async () => {
      const res = await request(ctx.app).post(`/api/events/${eventId}/book`).send({ tickets: 1 });
      expect(res.status).toBe(401);
    });

    it('rejects an invalid ticket count with 400 and leaves seats unchanged', async () => {
      const res = await book(aliceToken, 0);
      expect(res.status).toBe(400);
      expect(await seats()).toBe(5);
    });

    it('rejects more tickets than available with 409', async () => {
      const res = await book(aliceToken, 6);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('NOT_ENOUGH_SEATS');
      expect(await seats()).toBe(5);
    });

    it('rejects booking once the event has started', async () => {
      ctx.clock.now = inDays(8);
      const res = await book(aliceToken, 1);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_STARTED');
    });

    it('returns 404 for an unknown event', async () => {
      const res = await book(aliceToken, 1, 'missing');
      expect(res.status).toBe(404);
    });
  });

  describe('GET /api/bookings/me', () => {
    it("lists only the caller's bookings", async () => {
      await book(aliceToken, 1);
      await book(bobToken, 2);

      const res = await request(ctx.app).get('/api/bookings/me').set(bearer(aliceToken));

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0]).toMatchObject({ tickets: 1, totalPrice: 750 });
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels the booking and restores seats', async () => {
      const { body } = await book(aliceToken, 2);

      const res = await request(ctx.app).post(`/api/bookings/${body.booking.id}/cancel`).set(bearer(aliceToken));

      expect(res.status).toBe(200);
      expect(res.body.booking.status).toBe('cancelled');
      expect(await seats()).toBe(5);
    });

    it("forbids cancelling another user's booking", async () => {
      const { body } = await book(aliceToken, 2);
      const res = await request(ctx.app).post(`/api/bookings/${body.booking.id}/cancel`).set(bearer(bobToken));

      expect(res.status).toBe(403);
      expect(await seats()).toBe(3);
    });

    it('rejects a second cancellation', async () => {
      const { body } = await book(aliceToken, 2);
      await request(ctx.app).post(`/api/bookings/${body.booking.id}/cancel`).set(bearer(aliceToken));
      const res = await request(ctx.app).post(`/api/bookings/${body.booking.id}/cancel`).set(bearer(aliceToken));

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('ALREADY_CANCELLED');
      expect(await seats()).toBe(5);
    });

    it('rejects cancelling after the event starts', async () => {
      const { body } = await book(aliceToken, 2);
      ctx.clock.now = inDays(8);
      const res = await request(ctx.app).post(`/api/bookings/${body.booking.id}/cancel`).set(bearer(aliceToken));

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_STARTED');
    });
  });
});
