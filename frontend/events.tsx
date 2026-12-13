import React, { useState } from "react";
import { Field, Form } from "./components";
import {
  localTime,
  price,
  when,
  type Booking,
  type EventItem,
  type Values,
} from "./model";
export function Filters({
  initial,
  search,
}: {
  initial: Values;
  search: (v: Values) => void;
}) {
  return (
    <Form className="filters" onSave={search}>
      <div className="searchline">
        <Field
          name="name"
          label="Event name"
          placeholder="Search events"
          defaultValue={initial.name}
        />
        <Field
          name="venue"
          label="Venue"
          placeholder="Any venue"
          defaultValue={initial.venue}
        />
        <button className="primary">Search</button>
      </div>
      <details>
        <summary>Category, dates &amp; price</summary>
        <div className="gridfields">
          {["category", "dateFrom", "dateTo", "minPrice", "maxPrice"].map(
            (key, i) => (
              <Field
                key={key}
                name={key}
                label={
                  [
                    "Category",
                    "From",
                    "Until",
                    "Minimum price (₹)",
                    "Maximum price (₹)",
                  ][i]
                }
                type={i === 0 ? "text" : i < 3 ? "datetime-local" : "number"}
                defaultValue={initial[key]}
                min={i > 2 ? 0 : undefined}
                step={i > 2 ? "0.01" : undefined}
              />
            ),
          )}
        </div>
      </details>
    </Form>
  );
}
export function Editor({
  event,
  save,
  reset,
}: {
  event: EventItem | null;
  save: (v: Values) => void;
  reset: () => void;
}) {
  return (
    <Form className="editor surface" onSave={save}>
      <h2>{event ? "Edit event" : "New event"}</h2>
      <div className="gridfields">
        {(
          [
            "code",
            "name",
            "venue",
            "category",
            "startsAt",
            "ticketPrice",
            ...(event ? [] : ["seatsAvailable"]),
          ] as (keyof EventItem)[]
        ).map((key, i) => (
          <Field
            key={key}
            name={key}
            label={
              [
                "Event code",
                "Event name",
                "Venue",
                "Category",
                "Start time",
                "Ticket price (₹)",
                "Available seats",
              ][i]
            }
            type={i === 4 ? "datetime-local" : i >= 5 ? "number" : "text"}
            step={i === 4 ? "0.001" : i === 5 ? "0.01" : undefined}
            min={i >= 5 ? 0 : undefined}
            defaultValue={
              event
                ? key === "startsAt"
                  ? localTime(event.startsAt)
                  : event[key]
                : undefined
            }
            required
          />
        ))}
      </div>
      <div className="actions">
        <button className="primary">
          {event ? "Save changes" : "Create event"}
        </button>
        {event && (
          <button type="button" onClick={reset}>
            Cancel edit
          </button>
        )}
      </div>
    </Form>
  );
}
export function EventCard({
  event: e,
  admin,
  now,
  book,
  edit,
  remove,
  add,
}: {
  event: EventItem;
  admin: boolean;
  now: number;
  book: (n: number) => void;
  edit: () => void;
  remove: () => void;
  add: (n: number) => void;
}) {
  const [count, setCount] = useState("1"),
    started = Date.parse(e.startsAt) <= now;
  const d = new Date(e.startsAt);
  return (
    <article className="event surface">
      <header
        className={
          /music|concert|jazz/i.test(e.category) ? "poster" : "poster print"
        }
      >
        <div className="dateblock">
          <span>{d.toLocaleString("en-IN", { month: "short" })}</span>
          <b>{d.getDate()}</b>
        </div>
        <span className="category">{e.category}</span>
      </header>
      <div className="cardbody">
        <span className="status">
          {started ? "Started" : e.seatsAvailable ? "Upcoming" : "Sold out"}
        </span>
        <h2>{e.name}</h2>
        <p>{when(e.startsAt)}</p>
        <p>{e.venue}</p>
        <div className="cost">
          <strong>{price(e.ticketPrice)}</strong>
          <span>{e.seatsAvailable} seats available</span>
        </div>
        {admin ? (
          <>
            <div className="actions">
              <button onClick={edit}>Edit event</button>
              <button className="quiet" onClick={remove}>
                Delete
              </button>
            </div>
            <Form className="buy" onSave={(v) => add(Number(v.seats))}>
              <Field
                label="Additional seats"
                name="seats"
                type="number"
                min={1}
                required
              />
              <button>Add seats</button>
            </Form>
          </>
        ) : (
          <Form className="buy" onSave={() => book(Number(count))}>
            <Field
              label="Tickets"
              type="number"
              min={1}
              max={e.seatsAvailable}
              disabled={started || !e.seatsAvailable}
              required
              value={count}
              onChange={(ev) => setCount(ev.target.value)}
            />
            <button className="primary" disabled={started || !e.seatsAvailable}>
              {started
                ? "Unavailable"
                : e.seatsAvailable
                  ? "Book tickets"
                  : "Sold out"}
            </button>
          </Form>
        )}
      </div>
    </article>
  );
}
export function BookingCard({
  booking: b,
  now,
  cancel,
}: {
  booking: Booking;
  now: number;
  cancel: () => void;
}) {
  return (
    <article className="receipt surface">
      <div>
        <span className="status">{b.status}</span>
        <h2>{b.name}</h2>
        <p>
          {when(b.startsAt)} · {b.venue}
        </p>
      </div>
      <div className="stub">
        <strong>{price(b.totalPrice)}</strong>
        <p>
          {b.tickets} {b.tickets === 1 ? "ticket" : "tickets"}
        </p>
        {b.canCancel && Date.parse(b.startsAt) > now && (
          <button onClick={cancel}>Cancel booking</button>
        )}
      </div>
    </article>
  );
}
