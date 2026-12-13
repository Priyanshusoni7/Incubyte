import { randomBytes, randomUUID } from 'node:crypto';
import mysql from 'mysql2/promise';
import request from 'supertest';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

const origin = 'http://localhost:5173';
const users = [];
const events = [];
let db, app, owner, guest;

function post(path, body, cookie = '') {
  return request(app).post(path).set('Cookie', cookie).set('Origin', origin)
    .set('X-CSRF-Protection', '1').send(body);
}
async function account() {
  const login = { email: randomUUID() + '@example.test', password: randomBytes(20).toString('hex') };
  const user = await post('/api/auth/register', login).expect(201);
  users.push(user.body.id);
  const session = await post('/api/auth/login', login).expect(200);
  return session.headers['set-cookie'][0].split(';')[0];
}
async function fixture(seats, hours = 1) {
  const id = randomUUID();
  await db.execute('INSERT INTO events (id,code,name,venue,category,starts_at,ticket_price,seats_available) VALUES (?,?,?,?,?,TIMESTAMPADD(HOUR,?,UTC_TIMESTAMP(3)),?,?)',
    [id, id, 'Booking test', 'Test hall', 'Music', hours, '0.10', seats]);
  events.push(id);
  return id;
}
async function remaining(id) {
  const [[row]] = await db.execute('SELECT seats_available FROM events WHERE id=?', [id]);
  return row.seats_available;
}
const book = (id, tickets, cookie = owner) => post('/api/events/' + id + '/book', { tickets }, cookie);
const cancel = (id, cookie = owner) => post('/api/bookings/' + id + '/cancel', {}, cookie);
const mine = cookie => request(app).get('/api/bookings/me').set('Cookie', cookie);

beforeAll(async () => {
  const { DB_TEST_NAME: database, DB_NAME, DB_HOST: host, DB_PORT, DB_USER: user, DB_PASSWORD: password } = process.env;
  if (!DB_NAME || database !== 'incubyte1_test' || DB_NAME === database) throw Error('Unsafe test schema.');
  db = await mysql.createConnection({ host, port: Number(DB_PORT), user, password, database });
  const [[row]] = await db.query('SELECT DATABASE() AS name');
  expect(row.name).toBe(database);
  vi.stubEnv('DB_NAME', database);
  vi.stubEnv('APP_ORIGIN', origin);
  vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));
  ({ app } = await import('../../backend/app.ts'));
  owner = await account();
  guest = await account();
});
afterAll(async () => {
  try {
    if (db && events.length) {
      const [tables] = await db.query("SHOW TABLES LIKE 'bookings'");
      for (const id of events) {
        if (tables.length) await db.execute('DELETE FROM bookings WHERE event_id=?', [id]);
        await db.execute('DELETE FROM events WHERE id=?', [id]);
      }
    }
    for (const id of users) await db.execute('DELETE FROM users WHERE id=?', [id]);
  } finally { vi.unstubAllEnvs(); if (db) await db.end(); }
});

it('stores the exact historical price and restricts booking history and cancellation to the owner', async () => {
  const id = await fixture(5);
  const { body } = await book(id, 3).expect(201);
  expect(body).toMatchObject({ eventId: id, userId: users[0], tickets: 3, unitPrice: '0.10', totalPrice: '0.30', status: 'confirmed' });
  expect(Number.isFinite(Date.parse(body.bookedAt))).toBe(true);
  expect(await remaining(id)).toBe(2);
  await db.execute('UPDATE events SET ticket_price=8.00, deleted_at=UTC_TIMESTAMP(3) WHERE id=?', [id]);
  expect((await mine(owner).expect(200)).body.bookings).toEqual(expect.arrayContaining([expect.objectContaining({ id: body.id, totalPrice: '0.30' })]));
  expect((await mine(guest).expect(200)).body.bookings).toHaveLength(0);
  const denied = await cancel(body.id, guest);
  expect([403, 404]).toContain(denied.status);
  expect(await remaining(id)).toBe(2);
  const attempts = await Promise.all([cancel(body.id), cancel(body.id)]);
  expect(attempts.map(result => result.status).sort()).toEqual([200,409]);
  expect(await remaining(id)).toBe(5);
});

it('rejects invalid quantities and started events without changing inventory', async () => {
  const id = await fixture(1);
  for (const tickets of [0, -1, 1.5, '1']) await book(id, tickets).expect(400);
  await book(id, 2).expect(409);
  expect(await remaining(id)).toBe(1);
  const past = await fixture(2, -1);
  await book(past, 1).expect(409);
  expect(await remaining(past)).toBe(2);
  const { body } = await book(id, 1).expect(201);
  await db.execute('UPDATE events SET starts_at=UTC_TIMESTAMP(3) WHERE id=?', [id]);
  await cancel(body.id).expect(409);
  expect(await remaining(id)).toBe(0);
});

it('sells the final seat to one of two concurrent buyers', async () => {
  const id = await fixture(1);
  const attempts = await Promise.all([book(id, 1), book(id, 1, guest)]);
  expect(attempts.map(result => result.status).sort()).toEqual([201,409]);
  expect(await remaining(id)).toBe(0);
  const [[row]] = await db.execute('SELECT COUNT(*) AS count FROM bookings WHERE event_id=?', [id]);
  expect(row.count).toBe(1);
});

it('marketplace: event details return current price and availability', async () => {
  const id = await fixture(4);
  const response = await request(app).get('/api/events/' + id).set('Cookie', owner).expect(200);
  expect(response.body).toMatchObject({ id, category: 'Music', seatsAvailable: 4, ticketPrice: '0.10' });
});

it('marketplace: wishlist is idempotent, private and reflects live inventory', async () => {
  const id = await fixture(2);
  const path = '/api/wishlist/' + id;
  const change = method => request(app)[method](path).set('Origin', origin)
    .set('X-CSRF-Protection', '1').set('Cookie', owner).send({});
  const saved = cookie => request(app).get('/api/wishlist').set('Cookie', cookie);
  await change('put').expect(204);
  await change('put').expect(204);
  await book(id, 1).expect(201);
  expect((await saved(owner).expect(200)).body.events).toEqual([expect.objectContaining({ id, seatsAvailable: 1 })]);
  expect((await saved(guest).expect(200)).body.events).toEqual([]);
  await change('delete').expect(204);
  expect((await saved(owner).expect(200)).body.events).toEqual([]);
});

it('marketplace: admin analytics separate retained revenue and cancelled tickets', async () => {
  const id = await fixture(5);
  await book(id, 2).expect(201);
  const released = await book(id, 1).expect(201);
  await cancel(released.body.id).expect(200);
  const analytics = () => request(app).get('/api/admin/analytics').set('Cookie', guest);
  await analytics().expect(403);
  await db.execute("UPDATE users SET role='ADMIN' WHERE id=?", [users[1]]);
  const { body } = await analytics().expect(200);
  expect(body.events.find(row => row.id === id)).toMatchObject({
    revenue: '0.20', confirmedBookings: 1, ticketsSold: 2, cancelledBookings: 1, seatsAvailable: 3, occupancy: 40
  });
});

const waitlist = cookie => request(app).get('/api/waitlist').set('Cookie', cookie);
const membership = (method, id, cookie) => request(app)[method]('/api/waitlist/' + id)
  .set('Cookie', cookie).set('Origin', origin).set('X-CSRF-Protection', '1').send({});

it('waitlist: cancellation releases one opportunity in join order and duplicate joins preserve position', async () => {
  const id = await fixture(1);
  const purchased = await book(id, 1).expect(201);
  await membership('put', id, guest).expect(204);
  await membership('put', id, owner).expect(204);
  await membership('put', id, guest).expect(204);
  const ownEntry = async cookie => (await waitlist(cookie).expect(200)).body.entries.filter(e => e.eventId === id);
  expect(await ownEntry(guest)).toMatchObject([{ position: 1, status: 'waiting' }]);
  expect(await ownEntry(owner)).toMatchObject([{ position: 2, status: 'waiting' }]);
  await cancel(purchased.body.id).expect(200);
  expect(await ownEntry(guest)).toMatchObject([{ position: 1, status: 'available' }]);
  await book(id, 1, owner).expect(409);
  await book(id, 1, guest).expect(201);
  expect(await ownEntry(guest)).toEqual([]);
  expect(await ownEntry(owner)).toMatchObject([{ position: 1, status: 'waiting' }]);
});

it('waitlist: added seats reach the next customer when the first leaves', async () => {
  const id = await fixture(0);
  await membership('put', id, guest).expect(204);
  await membership('put', id, owner).expect(204);
  await db.execute("UPDATE users SET role='ADMIN' WHERE id=?", [users[0]]);
  await post('/api/events/'+id+'/add-seats',{seats:1},owner).expect(200);
  await book(id, 1, owner).expect(409);
  await membership('delete', id, guest).expect(204);
  await book(id, 1, owner).expect(201);
  expect(await remaining(id)).toBe(0);
});
