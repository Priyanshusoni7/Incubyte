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
    if (page === "My bookings") {
      setBookings((await api<{ bookings: Booking[] }>("bookings/me")).bookings);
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
        <fieldset disabled={busy}>
          {!user ? (
            <section className="authlayout">
              <div className="stage" aria-hidden="true" />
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
          ) : (
            <>
              <div className="heading">
                <h1>
                  {view === "Discover"
                    ? "Discover events"
                    : view === "Manage"
                      ? "Event management"
                      : "My bookings"}
                </h1>
              </div>
              {view === "Discover" && (
                <Filters
                  initial={filters}
                  search={(v) =>
                    void run(async () => {
                      setFilters(v);
                      await load(view, v);
                    })
                  }
                />
              )}
              {view === "Manage" && (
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
                      if (!edit) data.seatsAvailable = Number(v.seatsAvailable);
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
              )}
              {view === "My bookings" ? (
                <div className="list">
                  {bookings.map((b) => (
                    <BookingCard
                      key={b.id}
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
                  <h2 className="sectiontitle">
                    {view === "Manage"
                      ? "Your event listings"
                      : "Upcoming events"}{" "}
                    <span>{busy ? "" : events.length}</span>
                  </h2>
                  <div className="cards">
                    {events.map((e) => (
                      <EventCard
                        key={e.id}
                        event={e}
                        admin={view === "Manage"}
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
                            action: () =>
                              refresh(
                                "events/" + e.id + "/book",
                                "POST",
                                { tickets },
                                "Tickets booked. Find them in My bookings.",
                              ),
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
                  {!busy && !error && !events.length && (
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
