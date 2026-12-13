import { Router } from "express";
import type { RowDataPacket } from "mysql2/promise";
import { requireUser } from "./auth/session.js";
import { database, transaction } from "./database.js";
import { HttpError } from "./http.js";
import { columns } from "./events/service.js";

export const marketplace = Router();
marketplace.use(["/wishlist", "/admin/analytics"], requireUser);
marketplace.get("/wishlist", async (_req, res) => {
  const [events] = await database().execute(
    "SELECT " +
      columns +
      ",deleted_at AS deletedAt,(SELECT SUM(tickets) FROM bookings WHERE bookings.event_id=events.id AND status='confirmed' AND booked_at>=UTC_TIMESTAMP()-INTERVAL 1 DAY) AS recentSales FROM events JOIN wishlist ON events.id=wishlist.event_id WHERE user_id=? ORDER BY saved_at DESC,id",
    [res.locals.user.id],
  );
  res.json({ events });
});
marketplace.put("/wishlist/:id", async (req, res) => {
  await transaction(async (db) => {
    const [rows] = await db.execute<RowDataPacket[]>(
      "SELECT id FROM events WHERE id=? AND deleted_at IS NULL AND starts_at>UTC_TIMESTAMP(3) FOR UPDATE",
      [req.params.id],
    );
    if (!rows.length)
      throw new HttpError(404, "UNAVAILABLE", "Event unavailable.");
    await db.execute(
      "INSERT INTO wishlist(user_id,event_id) VALUES(?,?) ON DUPLICATE KEY UPDATE saved_at=saved_at",
      [res.locals.user.id, req.params.id],
    );
  });
  res.sendStatus(204);
});
marketplace.delete("/wishlist/:id", async (req, res) => {
  await database().execute(
    "DELETE FROM wishlist WHERE user_id=? AND event_id=?",
    [res.locals.user.id, req.params.id],
  );
  res.sendStatus(204);
});
marketplace.get("/admin/analytics", async (_req, res) => {
  if (res.locals.user.role !== "ADMIN")
    throw new HttpError(
      403,
      "ADMIN_REQUIRED",
      "Administrator access required.",
    );
  const [events] = await database().query<
    RowDataPacket[]
  >(`SELECT e.id,e.name,e.deleted_at AS deletedAt,e.starts_at AS startsAt,e.seats_available AS seatsAvailable,
    COUNT(CASE WHEN b.status='confirmed' THEN 1 END) AS confirmedBookings,
    COUNT(CASE WHEN b.status='cancelled' THEN 1 END) AS cancelledBookings,
    CAST(SUM(CASE WHEN b.status='confirmed' THEN b.tickets ELSE 0 END) AS UNSIGNED) AS ticketsSold,
    CAST(SUM(CASE WHEN b.status='confirmed' THEN b.total_price ELSE 0 END) AS DECIMAL(32,2)) AS revenue
    FROM events e LEFT JOIN bookings b ON b.event_id=e.id GROUP BY e.id ORDER BY revenue DESC,e.id`);
  const [trend] = await database()
    .query(`SELECT DATE_FORMAT(booked_at,'%Y-%m-%d') AS day,COUNT(*) AS bookings,
    SUM(CASE WHEN status='confirmed' THEN total_price ELSE 0 END) AS revenue FROM bookings
    GROUP BY day ORDER BY day`);
  res.json({
    events: events.map((row) => ({
      ...row,
      occupancy: Math.round(
        (100 * row.ticketsSold) / (row.ticketsSold + row.seatsAvailable || 1),
      ),
    })),
    trend,
  });
});
