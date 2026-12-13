import { randomUUID } from 'node:crypto';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { database, transaction } from '../database.js';
import { HttpError } from '../http.js';
import { metadata, searchFilter } from './validation.js';

const columns = 'id,code,name,venue,category,starts_at AS startsAt,ticket_price AS ticketPrice,seats_available AS seatsAvailable';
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
    'SELECT ' + columns + ' FROM events WHERE ' + where + ' ORDER BY starts_at,id', values);
  return events;
}

export async function saveEvent(data: Metadata, options: { seats: number } | { id: string }) {
  const values = [data.code, data.name, data.venue, data.category, data.startsAt, data.ticketPrice];
  try {
    return await transaction(async connection => {
      let id: string;
      if ('seats' in options) {
        id = randomUUID();
        await connection.execute('INSERT INTO events (id,code,name,venue,category,starts_at,ticket_price,seats_available) VALUES (?,?,?,?,?,?,?,?)',
          [id, ...values, options.seats]);
      } else {
        id = options.id;
        await eventRow(connection, id, true);
        await connection.execute('UPDATE events SET code=?,name=?,venue=?,category=?,starts_at=?,ticket_price=? WHERE id=?', [...values, id]);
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
    if (event.seatsAvailable + seats > 2147483647)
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
