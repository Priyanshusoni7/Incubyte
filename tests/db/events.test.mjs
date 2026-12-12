import { randomBytes, randomUUID } from 'node:crypto';
import mysql from 'mysql2/promise';
import request from 'supertest';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

const origin = 'http://localhost:5173';
const run = randomUUID();
const credentials = { email: run + '@example.test', password: randomBytes(24).toString('hex') };
const code = 'EV-' + run.toUpperCase();
const event = { code, name: 'Winter ' + run, venue: 'Town Hall', category: 'Music',
  startsAt: new Date(Date.now() + 86400000).toISOString(), ticketPrice: '120.50', seatsAvailable: 4 };
let db, app, cookie, userId;

function mutate(method, path, body) {
  return request(app)[method](path).set('Origin', origin).set('X-CSRF-Protection', '1')
    .set('Cookie', cookie).send(body);
}

beforeAll(async () => {
  const { DB_TEST_NAME: database, DB_NAME, DB_HOST: host, DB_PORT, DB_USER: user, DB_PASSWORD: password } = process.env;
  if (!DB_NAME || database !== 'incubyte1_test' || DB_NAME === database) throw Error('Unsafe test schema.');
  db = await mysql.createConnection({ host, port: Number(DB_PORT), database, user, password });
  const [[row]] = await db.query('SELECT DATABASE() AS name');
  expect(row.name).toBe(database);
  vi.stubEnv('DB_NAME', database);
  vi.stubEnv('APP_ORIGIN', origin);
  vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));
  ({ app } = await import('../../backend/app.ts'));
  const auth = path => request(app).post('/api/auth/' + path).set('Origin', origin)
    .set('X-CSRF-Protection', '1').send(credentials);
  const registered = await auth('register');
  expect(registered.status).toBe(201);
  userId = registered.body.id;
  const login = await auth('login');
  expect(login.status).toBe(200);
  cookie = login.headers['set-cookie'][0].split(';')[0];
});

afterAll(async () => {
  try {
    if (db && userId) {
      const [tables] = await db.query("SHOW TABLES LIKE 'events'");
      if (tables.length) await db.execute('DELETE FROM events WHERE code IN (?, ?)', [code, code + '-2']);
      await db.execute('DELETE FROM users WHERE id = ?', [userId]);
    }
  } finally {
    vi.unstubAllEnvs();
    if (db) await db.end();
  }
});

it('requires a session to list and search upcoming events', async () => {
  for (const path of ['/api/events', '/api/events/search'])
    expect((await request(app).get(path)).status).toBe(401);
});

it('enforces admin writes, normalized uniqueness, discovery filters and soft deletion', async () => {
  const path = '/api/events';
  expect((await mutate('post', path, event)).status).toBe(403);
  await db.execute("UPDATE users SET role = 'ADMIN' WHERE id = ?", [userId]);
  const created = await mutate('post', path, { ...event, code: ' ' + code.toLowerCase() + ' ' });
  expect(created.status).toBe(201);
  expect(created.body).toMatchObject({ code, seatsAvailable: 4, ticketPrice: '120.50' });
  expect((await mutate('post', path, event)).status).toBe(409);
  const id = created.body.id;
  const second = await mutate('post', path, { ...event, code: code + '-2', ticketPrice: '0.00' });
  expect(second.status).toBe(201);
  const metadata = { code, name: event.name, venue: event.venue, category: event.category,
    startsAt: event.startsAt, ticketPrice: event.ticketPrice };
  expect((await mutate('put', path + '/' + second.body.id, metadata)).status).toBe(409);
  const list = await request(app).get(path).set('Cookie', cookie);
  expect(list.status).toBe(200);
  expect(list.body.events.map(e => e.id)).toContain(id);
  const search = filters => request(app).get(path + '/search').set('Cookie', cookie).query(filters);
  const filters = { name: run, venue: 'hAlL', category: 'music', dateFrom: event.startsAt,
    dateTo: event.startsAt, minPrice: '120.50', maxPrice: '120.50' };
  const found = await search(filters);
  expect(found.status).toBe(200);
  expect(found.body.events.map(e => e.id)).toEqual([id]);
  for (const mismatch of [{ name: 'absent-' + run }, { venue: 'absent' }, { category: 'art' },
    { dateFrom: new Date(Date.parse(event.startsAt) + 1).toISOString(), dateTo: undefined },
    { maxPrice: '120.49', minPrice: '0' }]) {
    const response = await search({ ...filters, ...mismatch });
    expect(response.status).toBe(200);
    expect(response.body.events.some(e => e.id === id)).toBe(false);
  }
  expect((await mutate('put', path + '/' + id, { ...metadata, name: 'Updated' })).status).toBe(200);
  expect((await mutate('post', path + '/' + id + '/add-seats', { seats: 2 })).body.seatsAvailable).toBe(6);
  expect((await mutate('delete', path + '/' + id, {})).status).toBe(204);
  expect((await mutate('post', path, event)).status).toBe(409);
  expect((await search({ name: 'Updated' })).body.events.some(e => e.id === id)).toBe(false);
});
