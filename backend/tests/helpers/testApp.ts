import request from 'supertest';
import { createApp } from '../../src/app';
import { buildServices } from '../../src/container';
import { BcryptPasswordHasher } from '../../src/infrastructure/security/BcryptPasswordHasher';
import { InMemoryBookingRepository, InMemoryEventRepository, InMemoryUserRepository } from '../fakes/inMemoryRepositories';
import { FIXED_NOW } from './builders';

/**
 * Build the real Express app wired to in-memory repositories and a
 * controllable clock, plus helpers to obtain user and admin tokens.
 */
export function createTestApp() {
  const clock = { now: FIXED_NOW };
  const repositories = {
    users: new InMemoryUserRepository(),
    events: new InMemoryEventRepository(),
    bookings: new InMemoryBookingRepository(),
  };
  const hasher = new BcryptPasswordHasher(4);
  const services = buildServices({
    ...repositories,
    hasher,
    jwtSecret: 'test-secret',
    jwtExpiresIn: '1h',
    clock: () => clock.now,
  });
  const app = createApp(services);

  const registerUser = async (email = 'user@example.com') => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Test User', email, password: 'secret123' });
    return res.body.token as string;
  };

  const createAdmin = async (email = 'admin@example.com') => {
    await repositories.users.create({
      name: 'Admin',
      email,
      passwordHash: await hasher.hash('admin123'),
      role: 'admin',
    });
    const res = await request(app).post('/api/auth/login').send({ email, password: 'admin123' });
    return res.body.token as string;
  };

  return { app, clock, services, repositories, registerUser, createAdmin };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
