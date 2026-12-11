import { expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../../backend/app.ts';

it('reports process liveness while the database is unconfigured', async () => {
  const response = await request(app).get('/health');
  expect(response.status).toBe(200);
  expect(response.body).toEqual({ status: 'ok' });
});

it('returns a JSON error for an unknown API route', async () => {
  const response = await request(app).get('/api/missing');
  expect(response.status).toBe(404);
  expect(response.body.error?.code).toBe('NOT_FOUND');
});
