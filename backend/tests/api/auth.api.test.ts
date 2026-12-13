import request from 'supertest';
import { bearer, createTestApp } from '../helpers/testApp';

describe('Auth API', () => {
  let ctx: ReturnType<typeof createTestApp>;

  beforeEach(() => {
    ctx = createTestApp();
  });

  describe('POST /api/auth/register', () => {
    it('registers a user and returns 201 with a token', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Ravi', email: 'ravi@example.com', password: 'secret123' });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({ name: 'Ravi', email: 'ravi@example.com', role: 'user' });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('returns 409 with an error code for a duplicate email', async () => {
      await ctx.registerUser('dup@example.com');
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Dup', email: 'dup@example.com', password: 'secret123' });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatchObject({ code: 'EMAIL_TAKEN', message: expect.any(String) });
    });

    it('returns 400 with field details for invalid input', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({ email: 'bad' });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field: 'name' })]));
    });

    it('returns 400 for malformed JSON', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .set('Content-Type', 'application/json')
        .send('{"name": ');

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('BAD_REQUEST');
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns a token for valid credentials', async () => {
      await ctx.registerUser('login@example.com');
      const res = await request(ctx.app).post('/api/auth/login').send({ email: 'login@example.com', password: 'secret123' });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
    });

    it('returns 401 for bad credentials', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({ email: 'x@example.com', password: 'nope' });
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns the current user', async () => {
      const token = await ctx.registerUser('me@example.com');
      const res = await request(ctx.app).get('/api/auth/me').set(bearer(token));

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe('me@example.com');
    });
  });

  describe('protection', () => {
    it.each([
      ['no header', {}],
      ['a non-bearer header', { Authorization: 'Basic abc' }],
      ['an invalid token', { Authorization: 'Bearer not-a-jwt' }],
    ])('rejects %s on protected routes with 401', async (_label, headers) => {
      const res = await request(ctx.app).get('/api/events').set(headers);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  it('returns 404 JSON for unknown API routes', async () => {
    const res = await request(ctx.app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('exposes an unauthenticated health check', async () => {
    const res = await request(ctx.app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
