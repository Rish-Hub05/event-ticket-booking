import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import { createApp } from '../../src/app';
import { createTestApp } from '../helpers/testApp';

describe('App shell', () => {
  it('serves the built SPA and falls back to index.html for client routes', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spa-'));
    fs.writeFileSync(path.join(dir, 'index.html'), '<div id="root"></div>');
    const app = createApp(createTestApp().services, { staticDir: dir });

    const page = await request(app).get('/my-bookings');
    expect(page.status).toBe(200);
    expect(page.text).toContain('id="root"');

    const api = await request(app).get('/api/unknown');
    expect(api.status).toBe(404);
    expect(api.body.error.code).toBe('NOT_FOUND');
  });

  it('hides internal errors behind a generic 500 response', async () => {
    const { services } = createTestApp();
    jest.spyOn(services.authService, 'login').mockRejectedValueOnce(new Error('boom'));
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    const res = await request(createApp(services)).post('/api/auth/login').send({});

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } });
  });
});
