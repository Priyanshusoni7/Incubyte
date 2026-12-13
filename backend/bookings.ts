import {protectQueue} from './waitlist.js';
import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { requireUser } from './auth/session.js';
import { database, transaction } from './database.js';
import { fields, quantity } from './events/validation.js';
import { HttpError } from './http.js';

const details = 'id,user_id AS userId,event_id AS eventId,tickets,unit_price AS unitPrice,total_price AS totalPrice,booked_at AS bookedAt,status,cancelled_at AS cancelledAt';
const conflict = (message: string) => new HttpError(409, 'BOOKING_CONFLICT', message);
async function lockEvent(db: PoolConnection, id: string) {
  const [[event]] = await db.execute<RowDataPacket[]>('SELECT deleted_at,seats_available FROM events WHERE id=? FOR UPDATE', [id]);
  if (!event) throw new HttpError(404, 'EVENT_NOT_FOUND', 'Event not found.');
  // A new statement samples the database clock after any lock wait.
  const [[time]] = await db.execute<RowDataPacket[]>('SELECT starts_at > UTC_TIMESTAMP(3) AS upcoming FROM events WHERE id=?', [id]);
  if (!time.upcoming) throw conflict('This event has already started.');
  return event;
}

export const bookings = Router();
bookings.post('/events/:id/book', requireUser, async (req, res) => {
  const tickets = quantity(fields(req.body, ['tickets']).tickets, 'tickets');
  const eventId = req.params.id;
  const booking = await transaction(async db => {
    const event = await lockEvent(db, eventId);
    if (event.deleted_at) throw new HttpError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    if (tickets > event.seats_available) throw conflict('Insufficient seats available.');
    await protectQueue(db,eventId,res.locals.user.id,event.seats_available,tickets);
    const id = randomUUID();
    await db.execute('UPDATE events SET seats_available=seats_available-? WHERE id=?', [tickets,eventId]);
    await db.execute('INSERT INTO bookings (id,user_id,event_id,tickets,unit_price,total_price) SELECT ?,?,id,?,ticket_price,ticket_price * CAST(? AS UNSIGNED) FROM events WHERE id=?',
      [id,res.locals.user.id,tickets,tickets,eventId]);
    const [[row]] = await db.execute<RowDataPacket[]>('SELECT '+details+' FROM bookings WHERE id=?',[id]);
    return row;
  });
  res.status(201).json(booking);
});
bookings.get('/bookings/me', requireUser, async (_req,res) => {
  const [rows] = await database().execute<RowDataPacket[]>('SELECT b.*,e.name,e.venue,e.category,e.starts_at AS startsAt,(b.status="confirmed" AND e.starts_at>UTC_TIMESTAMP(3)) AS eligible FROM (SELECT '+details+' FROM bookings WHERE user_id=?) b JOIN events e ON e.id=b.eventId ORDER BY b.bookedAt DESC,b.id DESC', [res.locals.user.id]);
  res.json({ bookings: rows.map(({eligible,...row}) => ({...row,canCancel:Boolean(eligible)})) });
});
bookings.post('/bookings/:id/cancel', requireUser, async (req,res) => {
  const id = req.params.id;
  const result = await transaction(async db => {
    const [[owned]] = await db.execute<RowDataPacket[]>('SELECT event_id FROM bookings WHERE id=? AND user_id=?',[id,res.locals.user.id]);
    if (!owned) throw new HttpError(404,'BOOKING_NOT_FOUND','Booking not found.');
    await lockEvent(db,owned.event_id);
    const [[row]] = await db.execute<RowDataPacket[]>('SELECT tickets,status FROM bookings WHERE id=? AND user_id=? FOR UPDATE',[id,res.locals.user.id]);
    if (row.status !== 'confirmed') throw conflict('Booking has already been cancelled.');
    await db.execute("UPDATE bookings SET status='cancelled',cancelled_at=UTC_TIMESTAMP(3) WHERE id=?",[id]);
    await db.execute('UPDATE events SET seats_available=seats_available+? WHERE id=?',[row.tickets,owned.event_id]);
    const [[updated]] = await db.execute<RowDataPacket[]>('SELECT '+details+' FROM bookings WHERE id=?',[id]);
    return updated;
  });
  res.json(result);
});
