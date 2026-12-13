import { database } from '../database.js';
import { columns } from './service.js';
import type { RowDataPacket } from 'mysql2/promise';
import { Router, type RequestHandler } from 'express';
import { requireUser } from '../auth/session.js';
import { HttpError } from '../http.js';
import { addSeats, deleteEvent, saveEvent, upcoming } from './service.js';
import { fields, metadata, quantity } from './validation.js';

export const events = Router();
events.use(requireUser);
events.param('id', (_req, _res, next, id: string) => {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id))
    throw new HttpError(400, 'INVALID_ID', 'Invalid event ID.');
  next();
});
const admin: RequestHandler = (_req, res, next) => {
  if (res.locals.user.role !== 'ADMIN') throw new HttpError(403, 'ADMIN_REQUIRED', 'Administrator access required.');
  next();
};
events.get(['/', '/search'], async (req, res) => { res.json({ events: await upcoming(req.query) }); });
events.get('/:id', async(req,res)=>{
  const [[event]]=await database().execute<RowDataPacket[]>('SELECT '+columns+',deleted_at AS deletedAt FROM events WHERE id=?',[req.params.id]);
  if(!event)throw new HttpError(404,'NOT_FOUND','Event not found.');
  res.json(event);
});
events.post('/', admin, async (req, res) => {
  const data = metadata(req.body, true);
  res.status(201).json(await saveEvent(data, { seats: quantity(req.body.seatsAvailable, 'seatsAvailable', 0) }));
});
events.put('/:id', admin, async (req, res) => {
  res.json(await saveEvent(metadata(req.body, false), { id: req.params.id }));
});
events.post('/:id/add-seats', admin, async (req, res) => {
  const body = fields(req.body, ['seats']);
  res.json(await addSeats(req.params.id, quantity(body.seats, 'seats')));
});
events.delete('/:id', admin, async (req, res) => {
  await deleteEvent(req.params.id);
  res.sendStatus(204);
});
