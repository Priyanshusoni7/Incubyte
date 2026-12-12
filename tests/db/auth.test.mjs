import { randomBytes, randomUUID } from 'node:crypto';
import mysql from 'mysql2/promise';
import request from 'supertest';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

const email = 'auth-' + randomUUID() + '@example.test';
const credentials = { email, password: randomBytes(24).toString('hex') };
const origin = 'http://localhost:5173';
let app;
let connection;

beforeAll(async () => {
  const { DB_TEST_NAME: database, DB_NAME, DB_HOST: host, DB_PORT, DB_USER: user, DB_PASSWORD: password } = process.env;
  if (!DB_NAME || database !== 'incubyte1_test' || DB_NAME === database) throw Error('Unsafe test schema.');
  connection = await mysql.createConnection({ host, port: Number(DB_PORT), user, password, database });
  const [[row]] = await connection.query('SELECT DATABASE() AS name');
  expect(row.name).toBe(database);
  vi.stubEnv('DB_NAME', database);
  vi.stubEnv('APP_ORIGIN', origin);
  vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));
  ({ app } = await import('../../backend/app.ts'));
});

afterAll(async () => {
  try {
    if (connection) {
      const [tables] = await connection.query("SHOW TABLES LIKE 'users'");
      if (tables.length) await connection.execute('DELETE FROM users WHERE email = ?', [email]);
    }
  } finally {
    vi.unstubAllEnvs();
    if (connection) await connection.end();
  }
});

function post(path, body) {
  return request(app).post('/api/auth/' + path).set('Origin', origin)
    .set('X-CSRF-Protection', '1').send(body);
}

it('registers a normalized user once, stores a hash, restores login and revokes the cookie on logout', async () => {
  const registered = await post('register', { ...credentials, email: ' ' + email.toUpperCase() + ' ' });
  expect(registered.status).toBe(201);
  expect(registered.body).toEqual({ id: expect.any(String), email, role: 'USER' });
  const [[stored]] = await connection.execute('SELECT password_hash FROM users WHERE email = ?', [email]);
  expect(stored.password_hash).toMatch(/^\$argon2id\$/);
  expect((await post('register', credentials)).status).toBe(409);
  expect((await post('login', { ...credentials, password: 'incorrect-password' })).status).toBe(401);

  const login = await post('login', credentials);
  expect(login.status).toBe(200);
  expect(login.body).toEqual(registered.body);
  const cookie = login.headers['set-cookie'].find(value => /httponly/i.test(value));
  expect(cookie).toMatch(/SameSite=Lax/i);
  const token = cookie.split(';')[0];
  const restored = await request(app).get('/api/auth/me').set('Cookie', token);
  expect(restored.status).toBe(200);
  expect(restored.body).toEqual(registered.body);
  expect((await post('logout', {}).set('Cookie', token)).status).toBe(204);
  expect((await request(app).get('/api/auth/me').set('Cookie', token)).status).toBe(401);
});

it('rejects an anonymous session lookup', async () => {
  expect((await request(app).get('/api/auth/me')).status).toBe(401);
});

it('rejects registration with an administrator role', async () => {
  expect((await post('register', { ...credentials, role: 'ADMIN' })).status).toBe(400);
});

it('rejects login from an untrusted origin and login without the CSRF header', async () => {
  expect((await post('login', credentials).set('Origin', 'https://outside.example')).status).toBe(403);
  expect((await request(app).post('/api/auth/login').set('Origin', origin).send(credentials)).status).toBe(403);
});
