import request from 'supertest';
import { expect, it } from 'vitest';
import { app } from '../../backend/app.ts';

it('serves the React entry page and its JavaScript bundle at the public origin', async () => {
  const page = await request(app).get('/').set('Accept', 'text/html');
  expect(page.status).toBe(200);
  expect(page.type).toBe('text/html');
  expect(page.text).toContain('id="root"');
  const source = /<script[^>]+src="([^"]+)"/.exec(page.text)?.[1];
  expect(source).toMatch(/^\/assets\/.+\.js$/);
  const bundle = await request(app).get(source);
  expect(bundle.status).toBe(200);
  expect(bundle.type).toMatch(/javascript/);
});
