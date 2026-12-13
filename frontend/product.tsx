import React from "react";
import { QRCodeSVG } from "qrcode.react";
import { price, when, type Booking, type EventItem } from "./model";

export function Pass({
  booking: b,
  confirmation,
  show,
  bookings,
  discover,
}: {
  booking: Booking;
  confirmation: boolean;
  show: () => void;
  bookings: () => void;
  discover: () => void;
}) {
  const active = b.status === "confirmed";
  return (
    <section className="passpage">
      <h1>{confirmation ? "Booking confirmed" : "Digital ticket"}</h1>
      <article className={active?"pass":"pass inactive"}>
        <header>
          <span>BOX OFFICE</span>
          <strong>{active ? "CONFIRMED" : "CANCELLED"}</strong>
        </header>
        <div className="passbody"><span className="passlabel">Admission pass</span>
          <h2>{b.name}</h2>
          <p>{when(b.startsAt)}</p>
          <p>{b.venue}</p>
          <dl>
            <div>
              <dt>Tickets</dt>
              <dd>{b.tickets}</dd>
            </div>
            <div>
              <dt>Total</dt>
              <dd>{price(b.totalPrice)}</dd>
            </div>
          </dl>
        </div>
        <footer>
          <div>
            <small>Booking reference</small>
            <code>{b.id}</code>
          </div>
          {active && (
            <QRCodeSVG
              value={b.id}
              size={96}
              marginSize={4}
              title="Booking reference QR code"
            />
          )}
        </footer>
      </article>
      <div className="actions">
        {confirmation && (
          <button className="primary" onClick={show}>
            View digital ticket
          </button>
        )}
        <button onClick={() => window.print()}>Print ticket</button>
        <button onClick={bookings}>My bookings</button>
        <button onClick={discover}>Explore more events</button>
      </div>
    </section>
  );
}
type Performance = {
  id: string;
  name: string;
  revenue: string;
  confirmedBookings: number;
  cancelledBookings: number;
  ticketsSold: number;
  seatsAvailable: number;
  occupancy: number;
  deletedAt: string | null;
  startsAt: string;
};
export type Metrics = {
  events: Performance[];
  trend: { day: string; bookings: number; revenue: string }[];
};
export function Analytics({ data }: { data: Metrics }) {
  const rows = data.events,
    sum = (key: "ticketsSold" | "confirmedBookings" | "cancelledBookings") =>
      rows.reduce((a, r) => a + Number(r[key]), 0);
  const cents = rows.reduce(
    (a, r) => a + BigInt(r.revenue.replace(".", "")),
    0n,
  );
  const revenue = price(
    String(cents / 100n) + "." + String(cents % 100n).padStart(2, "0"),
  );
  const inventory = rows
    .filter((r) => !r.deletedAt && Date.parse(r.startsAt) > Date.now())
    .reduce((n, r) => n + r.seatsAvailable, 0);
  const recent = data.trend.slice(-14);
  return (
    <section className="analytics">
      <h2>Business overview</h2>
      <dl className="stats">
        {Object.entries({
          "Confirmed revenue": revenue,
          "Confirmed bookings": sum("confirmedBookings"),
          "Tickets sold": sum("ticketsSold"),
          "Available seats": inventory,
          "Cancelled bookings": sum("cancelledBookings"),
        }).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <details open>
        <summary>Event performance · highest revenue first</summary>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {["Event", "Revenue", "Sold", "Occupancy"].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <th>{r.name}</th>
                  <td>{price(r.revenue)}</td>
                  <td>{r.ticketsSold}</td>
                  <td>
                    <meter value={r.occupancy} max={100} /> {r.occupancy}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <details>
        <summary>Booking activity · last 14 active days (UTC)</summary>
        {recent.length ? (
          recent.map((d) => (
            <div className="trend" key={d.day}>
              <span>{d.day}</span>
              <meter
                value={d.bookings}
                max={Math.max(...recent.map((r) => r.bookings), 1)}
              />
              <span>
                {d.bookings} bookings · {price(d.revenue)}
              </span>
            </div>
          ))
        ) : (
          <p>No bookings yet.</p>
        )}
      </details>
    </section>
  );
}
export function Suggestions({
  events,
  title,
}: {
  events: EventItem[];
  title: string;
}) {
  if (!events.length) return null;
  return (
    <aside className="suggest">
      <h2>{title}</h2>
      {events.slice(0, 3).map((e) => (
        <a key={e.id} href={"#event/" + encodeURIComponent(e.id)}>
          {e.name} · {price(e.ticketPrice)}
        </a>
      ))}
    </aside>
  );
}
