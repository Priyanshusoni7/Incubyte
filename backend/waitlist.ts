import { Router } from "express";
import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { requireUser } from "./auth/session.js";
import { database, transaction } from "./database.js";
import { HttpError } from "./http.js";

// Call only while holding the event lock. One seat per eligible member;
// inventory beyond the queue stays available to everyone.
export async function protectQueue(
  db: PoolConnection,
  eventId: string,
  userId: string,
  seats: number,
  tickets: number,
) {
  const [[row]] = await db.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total,
    (SELECT COUNT(*) FROM event_waitlist ahead JOIN event_waitlist mine
     ON mine.event_id=ahead.event_id AND ahead.sequence_id<=mine.sequence_id
     WHERE mine.event_id=? AND mine.user_id=?) AS position
    FROM event_waitlist WHERE event_id=?`,
    [eventId, userId, eventId],
  );
  const eligible = row.position > 0 && row.position <= seats;
  if (tickets > Math.max(0, seats - row.total) + Number(eligible))
    throw new HttpError(
      409,
      "WAITLIST_PRIORITY",
      "These seats are reserved for earlier waitlist members.",
    );
  if (eligible)
    await db.execute(
      "DELETE FROM event_waitlist WHERE event_id=? AND user_id=?",
      [eventId, userId],
    );
}
export const waitlist = Router();
waitlist.use(requireUser);
waitlist.get("/", async (_req, res) => {
  const [entries] = await database().execute<RowDataPacket[]>(
    `SELECT e.id AS eventId,e.name,e.venue,e.starts_at AS startsAt,e.ticket_price AS ticketPrice,e.seats_available AS seats,
    (e.deleted_at IS NOT NULL OR e.starts_at<=UTC_TIMESTAMP(3)) AS closed,
    (SELECT COUNT(*) FROM event_waitlist a WHERE a.event_id=w.event_id AND a.sequence_id<=w.sequence_id) AS position
    FROM event_waitlist w JOIN events e ON e.id=w.event_id WHERE w.user_id=? ORDER BY w.sequence_id`,
    [res.locals.user.id],
  );
  res.json({
    entries: entries.map(({ seats, closed, ...e }) => ({
      ...e,
      status: closed ? "closed" : e.position <= seats ? "available" : "waiting",
    })),
  });
});
waitlist.put("/:id", async (req, res) => {
  await transaction(async (db) => {
    const [[event]] = await db.execute<RowDataPacket[]>(
      "SELECT seats_available,deleted_at FROM events WHERE id=? FOR UPDATE",
      [req.params.id],
    );
    if (!event || event.deleted_at)
      throw new HttpError(404, "NOT_FOUND", "Event unavailable.");
    const [[time]] = await db.execute<RowDataPacket[]>(
      "SELECT starts_at>UTC_TIMESTAMP(3) AS future FROM events WHERE id=?",
      [req.params.id],
    );
    if (!time.future)
      throw new HttpError(409, "STARTED", "This event has started.");
    const args = [req.params.id, res.locals.user.id];
    const [prior] = await db.execute<RowDataPacket[]>(
      "SELECT sequence_id FROM event_waitlist WHERE event_id=? AND user_id=?",
      args,
    );
    if (prior.length) return;
    if (event.seats_available)
      throw new HttpError(
        409,
        "AVAILABLE",
        "Tickets have become available. Refresh event details.",
      );
    await db.execute(
      "INSERT INTO event_waitlist(event_id,user_id) VALUES(?,?)",
      args,
    );
  });
  res.sendStatus(204);
});
waitlist.delete("/:id", async (req, res) => {
  await transaction(async (db) => {
    await db.execute("SELECT id FROM events WHERE id=? FOR UPDATE", [
      req.params.id,
    ]);
    await db.execute(
      "DELETE FROM event_waitlist WHERE event_id=? AND user_id=?",
      [req.params.id, res.locals.user.id],
    );
  });
  res.sendStatus(204);
});
