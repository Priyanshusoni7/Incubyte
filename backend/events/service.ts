import { randomUUID } from 'node:crypto';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { database, transaction } from '../database.js';
import { HttpError } from '../http.js';
import { metadata, searchFilter } from './validation.js';

export const columns = 'description,highlights,id,code,name,venue,category,starts_at AS startsAt,ticket_price AS ticketPrice,seats_available AS seatsAvailable';
type Metadata = ReturnType<typeof metadata>;

async function eventRow(connection: PoolConnection, id: string, lock = false) {
  const [rows] = await connection.execute<RowDataPacket[]>(
    'SELECT ' + columns + ' FROM events WHERE id=? AND deleted_at IS NULL' + (lock ? ' FOR UPDATE' : ''), [id]);
  if (!rows.length) throw new HttpError(404, 'EVENT_NOT_FOUND', 'Event not found.');
  return rows[0];
}

export async function upcoming(query: unknown) {
  const { where, values } = searchFilter(query);
  const [events] = await database().execute<RowDataPacket[]>(
    "SELECT " + columns + ", (SELECT CAST(COALESCE(SUM(tickets),0) AS UNSIGNED) FROM bookings WHERE event_id=events.id AND status='confirmed' AND booked_at>=UTC_TIMESTAMP()-INTERVAL 1 DAY) AS recentSales FROM events WHERE " + where + ' ORDER BY starts_at,id', values);
  return events;
}

export async function saveEvent(data: Metadata, options: { seats: number } | { id: string }) {
  const values = [data.code, data.name, data.venue, data.category, data.startsAt, data.ticketPrice, data.description, data.highlights];
  try {
    return await transaction(async connection => {
      let id: string;
      if ('seats' in options) {
        id = randomUUID();
        await connection.execute('INSERT INTO events (id,code,name,venue,category,starts_at,ticket_price,description,highlights,seats_available) VALUES (?,?,?,?,?,?,?,?,?,?)',
          [id, ...values, options.seats]);
      } else {
        id = options.id;
        const current = await eventRow(connection, id, true);
        if (current.startsAt.getTime() !== data.startsAt.getTime()) {
          const [confirmed] = await connection.execute<RowDataPacket[]>("SELECT id FROM bookings WHERE event_id=? AND status='confirmed' LIMIT 1", [id]);
          if (confirmed.length) throw new HttpError(409, 'START_LOCKED', 'Confirmed bookings prevent changing the start time.');
        }
        await connection.execute('UPDATE events SET code=?,name=?,venue=?,category=?,starts_at=?,ticket_price=?,description=COALESCE(?,description),highlights=COALESCE(?,highlights) WHERE id=?', [...values, id]);
      }
      return eventRow(connection, id);
    });
  } catch (error) {
    if ((error as { code?: string }).code === 'ER_DUP_ENTRY')
      throw new HttpError(409, 'DUPLICATE_CODE', 'An event already uses this code.');
    throw error;
  }
}

export async function addSeats(id: string, seats: number) {
  return transaction(async connection => {
    const event = await eventRow(connection, id, true);
    const [[reserved]] = await connection.execute<RowDataPacket[]>("SELECT COALESCE(SUM(tickets),0) AS seats FROM bookings WHERE event_id=? AND status='confirmed'", [id]);
    if (event.seatsAvailable + seats + Number(reserved.seats) > 2147483647)
      throw new HttpError(409, 'INVENTORY_LIMIT', 'Seat count exceeds the supported limit.');
    await connection.execute('UPDATE events SET seats_available=seats_available+? WHERE id=?', [seats, id]);
    return eventRow(connection, id);
  });
}

export async function deleteEvent(id: string) {
  await transaction(async connection => {
    await eventRow(connection, id, true);
    await connection.execute('UPDATE events SET deleted_at=UTC_TIMESTAMP(3) WHERE id=?', [id]);
  });
}
