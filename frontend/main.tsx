import { Queue, Spotlight, type QueueEntry } from "./queue";
import { Pass, Analytics, Suggestions, type Metrics } from "./product";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Brand,
  Confirm,
  Empty,
  Field,
  Form,
  type Decision,
} from "./components";
import { BookingCard, Editor, EventCard, Filters } from "./events";
import {
  api,
  price,
  type User,
  type EventItem,
  type Booking,
  type Values,
  type View,
} from "./model";
import "./style.css";

function App() {
  const [user, setUser] = useState<User | null>(null),
    [register, setRegister] = useState(false),
    [view, setView] = useState<View>("Discover");
  const [events, setEvents] = useState<EventItem[]>([]),
    [bookings, setBookings] = useState<Booking[]>([]);
  const [filters, setFilters] = useState<Values>({}),
    [edit, setEdit] = useState<EventItem | null>(null),
    [decision, decide] = useState<Decision | null>(null);
  const [busy, setBusy] = useState(true),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [now, setNow] = useState(Date.now);
  const [saved, setSaved] = useState<EventItem[]>([]),
    [catalog, setCatalog] = useState<EventItem[]>([]);
  const [detail, setDetail] = useState<EventItem | null>(null),
    [pass, setPass] = useState<Booking | null>(null),
    [confirmation, setConfirmation] = useState(false);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const available = catalog.filter(
    (e) => e.seatsAvailable > 0 && Date.parse(e.startsAt) > now,
  );
  const related = (id: string, category?: string) =>
    available
      .filter((e) => e.id !== id)
      .sort(
        (a, b) =>
          Number(b.category === category) - Number(a.category === category),
      );
  useEffect(() => {
    if (!user) return;
    let active = true,
      revision = 0;
    async function route() {
      const current = ++revision;
      const match = /^#event\/([^/]+)$/.exec(location.hash);
      if (!match) {
        setDetail(null);
        return;
      }
      try {
        const row = await api<EventItem>(
          "events/" + encodeURIComponent(decodeURIComponent(match[1])),
        );
        if (active && current === revision) {
          setDetail(row);
          setPass(null);
          setError("");
          setNotice("");
        }
      } catch (err) {
        if (active && current === revision) {
          setDetail(null);
          setError(err instanceof Error ? err.message : "Event unavailable.");
        }
      }
    }
    void route();
    window.addEventListener("hashchange", route);
    return () => {
      active = false;
      window.removeEventListener("hashchange", route);
    };
  }, [user]);
  function clearDetail() {
    history.replaceState(null, "", location.pathname + location.search);
    setDetail(null);
  }
  async function toggle(e: EventItem) {
    const exists = saved.some((item) => item.id === e.id);
    await api("wishlist/" + e.id, exists ? "DELETE" : "PUT");
    setSaved((await api<{ events: EventItem[] }>("wishlist")).events);
    setNotice(exists ? "Removed from wishlist." : "Saved to wishlist.");
  }
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const ready = queue.filter(
    (e) => e.status === "available" && Date.parse(e.startsAt) > now,
  );
  async function readQueue() {
    return (await api<{ entries: QueueEntry[] }>("waitlist")).entries;
  }
  useEffect(() => {
    if (!user) return;
    let active = true;
    const poll = async () => {
      try {
        const entries = await readQueue();
        if (active) setQueue(entries);
      } catch {
        /* Retry on next focus or poll. */
      }
    };
    const timer = setInterval(poll, 15000);
    window.addEventListener("focus", poll);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", poll);
    };
  }, [user]);
  function changeQueue(id: string, leave: boolean) {
    void run(async () => {
      await api("waitlist/" + id, leave ? "DELETE" : "PUT");
      setQueue(await readQueue());
      setNotice(leave ? "You left the waitlist." : "You joined the waitlist.");
    });
  }
  function claim(e: QueueEntry) {
    decide({
      title: "Book your available seat?",
      description: e.name + " · " + price(e.ticketPrice),
      confirm: "Confirm booking",
      dismiss: "Go back",
      action: async () => {
        const b = await api<Booking>("events/" + e.eventId + "/book", "POST", {
          tickets: 1,
        });
        clearDetail();
        setPass({ ...b, name: e.name, venue: e.venue, startsAt: e.startsAt });
        setConfirmation(true);
        await load("Discover");
      },
    });
  }
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function load(page: View, values: Values = filters) {
    const [entries, wishlist, historyRows, all] = await Promise.all([
      readQueue(),
      api<{ events: EventItem[] }>("wishlist"),
      api<{ bookings: Booking[] }>("bookings/me"),
      api<{ events: EventItem[] }>("events/search?"),
    ]);
    setQueue(entries);
    setSaved(wishlist.events);
    setBookings(historyRows.bookings);
    setCatalog(all.events);
    if (page === "Manage") setMetrics(await api<Metrics>("admin/analytics"));
    if (page === "My wishlist" || page === "My waitlist") return;
    if (page === "My bookings") {
      return;
    }
    const q = new URLSearchParams();
    if (page === "Discover")
      for (const [key, val] of Object.entries(values))
        if (val)
          q.set(
            key,
            key.startsWith("date") ? new Date(val).toISOString() : val,
          );
    if (!q.size) {
      setEvents(all.events);
      return;
    }
    setEvents(
      (await api<{ events: EventItem[] }>("events/search?" + q)).events,
    );
  }
  useEffect(() => {
    void run(async () => {
      const response = await fetch("/api/auth/me");
      if (response.status === 401) return;
      if (!response.ok) throw Error("Could not restore session.");
      setUser(await response.json());
      await load("Discover", {});
    });
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const go = (page: View) =>
    void run(async () => {
      clearDetail();
      setPass(null);
      setView(page);
      setEdit(null);
      setEvents([]);
      setBookings([]);
      await load(page);
    });
  const refresh = async (
    path: string,
    method: string,
    data: Record<string, string | number>,
    message: string,
  ) => {
    await api(path, method, data);
    await load(view);
    setNotice(message);
  };
  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="mast">
        <div className="bar">
          <Brand />
          {user && (
            <>
              <nav aria-label="Main navigation">
                {(
                  [
                    "Discover",
                    "My wishlist",
                    "My waitlist",
                    "My bookings",
                    ...(user.role === "ADMIN" ? ["Manage"] : []),
                  ] as View[]
                ).map((p) => (
                  <button
                    key={p}
                    aria-current={view === p ? "page" : undefined}
                    disabled={busy}
                    onClick={() => go(p)}
                  >
                    {p}
                  </button>
                ))}
              </nav>
              <button
                className="logout"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await api("auth/logout", "POST");
                    clearDetail();
                    setPass(null);
                    setSaved([]);
                    setCatalog([]);
                    setMetrics(null);
                    setQueue([]);
                    setUser(null);
                    setView("Discover");
                    setFilters({});
                    setEvents([]);
                    setBookings([]);
                  })
                }
              >
                Sign out
              </button>
            </>
          )}
        </div>
      </header>
      <main id="content">
        {error && (
          <p role="alert" className="feedback error">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="feedback">
            {notice}
          </p>
        )}
        {busy && (
          <p role="status" className="loading">
            Loading…
          </p>
        )}
        {user && ready.length > 0 && view !== "My waitlist" && !pass && (
          <div className="offer" role="status">
            A waitlisted seat is available.{" "}
            <button onClick={() => go("My waitlist")}>View opportunity</button>
          </div>
        )}
        <fieldset disabled={busy}>
          {!user ? (
            <section className="authlayout">
              <div className="stage" aria-hidden="true">
                <span className="authmark">
                  BOX
                  <br />
                  OFFICE
                </span>
              </div>
              <div className="authbox">
                <h1>{register ? "Create an account" : "Sign in"}</h1>
                <p>
                  {register
                    ? "Create an account to book your first event."
                    : "Access your tickets and discover upcoming events."}
                </p>
                <Form
                  className="authform"
                  onSave={(v) =>
                    void run(async () => {
                      if (register) await api("auth/register", "POST", v);
                      setUser(await api<User>("auth/login", "POST", v));
                      setRegister(false);
                      await load("Discover", {});
                    })
                  }
                >
                  <Field
                    label="Email address"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                  />
                  <Field
                    label="Password"
                    name="password"
                    type="password"
                    autoComplete={
                      register ? "new-password" : "current-password"
                    }
                    minLength={register ? 8 : undefined}
                    maxLength={256}
                    required
                  />
                  {register && <small>Use at least 8 characters.</small>}
                  <button className="primary">
                    {register ? "Create account" : "Sign in"}
                  </button>
                </Form>
                <button
                  className="link"
                  onClick={() => {
                    setRegister(!register);
                    setError("");
                  }}
                >
                  {register
                    ? "Already registered? Sign in"
                    : "Create an account"}
                </button>
              </div>
            </section>
          ) : pass ? (
            <>
              <Pass
                booking={pass}
                confirmation={confirmation}
                show={() => setConfirmation(false)}
                bookings={() => go("My bookings")}
                discover={() => go("Discover")}
              />
              <Suggestions
                title="More events to explore"
                events={related(pass.eventId ?? "", pass.category)}
              />
            </>
          ) : (
            <>
              <div className="heading">
                {detail && (
                  <button className="link" onClick={() => go("Discover")}>
                    ← Discover
                  </button>
                )}
                <h1>
                  {detail
                    ? "Event details"
                    : view === "Discover"
                      ? "Discover events"
                      : view === "Manage"
                        ? "Event management"
                        : view}
                </h1>
              </div>
              {!detail &&
                view === "Discover" &&
                available.length > 0 &&
                !Object.values(filters).some(Boolean) && (
                  <Spotlight event={available[0]} />
                )}
              {!detail && view === "Discover" && (
                <Filters
                  key={JSON.stringify(filters)}
                  initial={filters}
                  search={(v) =>
                    void run(async () => {
                      setFilters(v);
                      await load(view, v);
                    })
                  }
                />
              )}
              {!detail && view === "Discover" && (
                <div className="chips">
                  {[...new Set(catalog.map((e) => e.category))].map((c) => (
                    <button
                      key={c}
                      aria-pressed={filters.category === c}
                      onClick={() =>
                        void run(async () => {
                          const next = {
                            ...filters,
                            category: filters.category === c ? "" : c,
                          };
                          setFilters(next);
                          await load(view, next);
                        })
                      }
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
              {!detail && view === "Manage" && metrics && (
                <Analytics data={metrics} />
              )}
              {!detail && view === "Manage" && (
                <details
                  className="admineditor"
                  key={edit?.id ?? "new"}
                  open={edit ? true : undefined}
                >
                  <summary>
                    {edit ? "Edit selected event" : "Create an event"}
                  </summary>
                  <Editor
                    key={edit?.id ?? "new"}
                    event={edit}
                    reset={() => setEdit(null)}
                    save={(v) =>
                      void run(async () => {
                        const data: Record<string, string | number> = {
                          ...v,
                          startsAt: new Date(v.startsAt).toISOString(),
                        };
                        if (!edit)
                          data.seatsAvailable = Number(v.seatsAvailable);
                        await refresh(
                          "events" + (edit ? "/" + edit.id : ""),
                          edit ? "PUT" : "POST",
                          data,
                          "Event saved.",
                        );
                        setEdit(null);
                      })
                    }
                  />
                </details>
              )}
              {!detail && view === "My waitlist" ? (
                <Queue
                  entries={queue}
                  leave={(id) => changeQueue(id, true)}
                  claim={claim}
                />
              ) : !detail && view === "My bookings" ? (
                <div className="list">
                  {bookings.map((b) => (
                    <BookingCard
                      key={b.id}
                      pass={() => {
                        setConfirmation(false);
                        setPass(b);
                      }}
                      booking={b}
                      now={now}
                      cancel={() =>
                        decide({
                          title: "Cancel booking?",
                          description:
                            b.name +
                            " · " +
                            b.tickets +
                            " ticket(s) will be released.",
                          confirm: "Cancel booking",
                          dismiss: "Keep booking",
                          action: () =>
                            refresh(
                              "bookings/" + b.id + "/cancel",
                              "POST",
                              {},
                              "Booking cancelled.",
                            ),
                        })
                      }
                    />
                  ))}
                  {!busy && !error && !bookings.length && (
                    <Empty title="No bookings yet">
                      Your tickets will appear here after you book an event.{" "}
                      <button className="link" onClick={() => go("Discover")}>
                        Discover events
                      </button>
                    </Empty>
                  )}
                </div>
              ) : (
                <>
                  {!detail && (
                    <h2 className="sectiontitle">
                      {view === "Manage"
                        ? "Your event listings"
                        : view === "My wishlist"
                          ? "Saved events"
                          : "Upcoming events"}{" "}
                      <span>
                        {busy
                          ? ""
                          : view === "My wishlist"
                            ? saved.length
                            : events.length}
                      </span>
                    </h2>
                  )}
                  <div className={detail ? "detailgrid" : "cards"}>
                    {(detail
                      ? [detail]
                      : view === "My wishlist"
                        ? saved
                        : events
                    ).map((e) => (
                      <EventCard
                        key={e.id}
                        queued={queue.some((q) => q.eventId === e.id)}
                        join={() => changeQueue(e.id, false)}
                        waitlist={() => go("My waitlist")}
                        event={e}
                        detail={!!detail}
                        saved={saved.some((item) => item.id === e.id)}
                        toggle={() => void run(() => toggle(e))}
                        featured={available[0]?.id === e.id}
                        admin={!detail && view === "Manage"}
                        now={now}
                        book={(tickets) =>
                          decide({
                            title: "Review your booking",
                            description:
                              e.name +
                              " · " +
                              tickets +
                              " ticket(s) · " +
                              price(e.ticketPrice, tickets),
                            confirm: "Confirm booking",
                            dismiss: "Go back",
                            action: async () => {
                              const b = await api<Booking>(
                                "events/" + e.id + "/book",
                                "POST",
                                { tickets },
                              );
                              clearDetail();
                              setPass({
                                ...b,
                                name: e.name,
                                venue: e.venue,
                                startsAt: e.startsAt,
                                category: e.category,
                              });
                              setConfirmation(true);
                              await load("Discover");
                            },
                          })
                        }
                        edit={() => {
                          setEdit(e);
                          window.scrollTo(0, 0);
                        }}
                        remove={() =>
                          decide({
                            title: "Delete event?",
                            description:
                              e.name + " will be removed from discovery.",
                            confirm: "Delete event",
                            dismiss: "Keep event",
                            action: () =>
                              refresh(
                                "events/" + e.id,
                                "DELETE",
                                {},
                                "Event deleted.",
                              ),
                          })
                        }
                        add={(seats) =>
                          void run(() =>
                            refresh(
                              "events/" + e.id + "/add-seats",
                              "POST",
                              { seats },
                              "Seats added.",
                            ),
                          )
                        }
                      />
                    ))}
                  </div>
                  {detail && (
                    <Suggestions
                      title={
                        detail.seatsAvailable && !detail.deletedAt
                          ? "Similar events"
                          : "Available alternatives"
                      }
                      events={related(detail.id, detail.category)}
                    />
                  )}
                  {!detail &&
                    view === "My wishlist" &&
                    saved.some(
                      (e) =>
                        !e.seatsAvailable ||
                        e.deletedAt ||
                        Date.parse(e.startsAt) <= now,
                    ) && (
                      <Suggestions
                        title="Available alternatives"
                        events={related(
                          "",
                          saved.find((e) => !e.seatsAvailable || e.deletedAt)
                            ?.category,
                        )}
                      />
                    )}
                  {!detail &&
                    view === "Discover" &&
                    bookings.some((b) => b.category) && (
                      <Suggestions
                        title="Based on your bookings"
                        events={available.filter((e) =>
                          bookings.some(
                            (b) =>
                              b.status === "confirmed" &&
                              b.category === e.category &&
                              b.eventId !== e.id,
                          ),
                        )}
                      />
                    )}
                  {!detail &&
                    view === "My wishlist" &&
                    !saved.length &&
                    !busy && (
                      <Empty title="Your wishlist is empty">
                        Save an event to see its current price and availability
                        here.
                      </Empty>
                    )}
                  {!detail &&
                    view !== "My wishlist" &&
                    !busy &&
                    !error &&
                    !events.length && (
                      <Empty title="No upcoming events">
                        {view === "Manage"
                          ? "Create an event above to publish a listing."
                          : "Try a different venue, date or search term."}
                      </Empty>
                    )}
                </>
              )}
            </>
          )}
        </fieldset>
      </main>
      {decision && (
        <Confirm
          decision={decision}
          close={() => decide(null)}
          accept={() => {
            decide(null);
            void run(decision.action);
          }}
        />
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
