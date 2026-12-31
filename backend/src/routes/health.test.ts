import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { createDb } from '../db/client.js';

const db = createDb(
  process.env.DATABASE_URL ?? 'postgres://visitatec:visitatec@localhost:5432/visitatec',
);

afterAll(async () => {
  await db.$pool.end();
});

describe('GET /health', () => {
  it('responds with status ok', async () => {
    const app = createApp({
      corsOrigin: 'http://localhost:5173',
      db,
      jwtSecret: 'test-secret-with-at-least-32-characters!',
    });

    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});
