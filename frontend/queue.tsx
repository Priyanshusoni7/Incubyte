import React from "react";
import { price, when, type EventItem } from "./model";
import { Empty } from "./components";

export type QueueEntry = {
  eventId: string;
  name: string;
  venue: string;
  startsAt: string;
  ticketPrice: string;
  position: number;
  status: "available" | "waiting" | "closed";
};
export function Queue({
  entries,
  leave,
  claim,
}: {
  entries: QueueEntry[];
  leave: (id: string) => void;
  claim: (e: QueueEntry) => void;
}) {
  if (!entries.length)
    return (
      <Empty title="No waitlisted events">
        Join a sold-out event’s waitlist to get first access when a seat opens.
      </Empty>
    );
  return (
    <div className="queue">
      {entries.map((e) => (
        <article key={e.eventId} className={"queueitem " + e.status}>
          <div className="place">
            <small>Position</small>
            <b>{String(e.position).padStart(2, "0")}</b>
          </div>
          <div>
            <p className="signal">
              {e.status === "available"
                ? "A seat is available"
                : e.status === "closed"
                  ? "Event unavailable"
                  : "Waiting for inventory"}
            </p>
            <h2>{e.name}</h2>
            <p>
              {when(e.startsAt)} · {e.venue}
            </p>
          </div>
          <div className="queueactions">
            <strong>{price(e.ticketPrice)}</strong>
            {e.status === "available" && (
              <button className="primary" onClick={() => claim(e)}>
                Book my seat
              </button>
            )}
            <button onClick={() => leave(e.eventId)}>Leave waitlist</button>
          </div>
        </article>
      ))}
    </div>
  );
}
export function Spotlight({ event: e }: { event: EventItem }) {
  const image = (
    {
      music: "live-stage",
      workshop: "workshop",
      culture: "culture",
      comedy: "comedy",
      film: "film",
    } as Record<string, string>
  )[e.category.toLowerCase()];
  return (
    <section className="spotlight">
      <div>
        <span>{e.category} / Featured event</span>
        <h2>{e.name}</h2>
        <p>
          {when(e.startsAt)} · {e.venue}
        </p>
        <a href={"#event/" + encodeURIComponent(e.id)}>
          Explore event <span aria-hidden="true">↗</span>
        </a>
      </div>
      {image && <img src={"/" + image + ".jpg"} alt="" />}
    </section>
  );
}
