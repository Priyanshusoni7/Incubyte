export type User = { email: string; role: string };
export type EventItem = {
  id: string;
  description?: string;
  highlights?: string;
  deletedAt?: string;
  recentSales?: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  seatsAvailable: number;
  ticketPrice: string;
};
export type Booking = {
  eventId?: string;
  category?: string;
  id: string;
  name: string;
  venue: string;
  startsAt: string;
  tickets: number;
  totalPrice: string;
  status: string;
  canCancel: boolean;
};
export type Values = Record<string, string>;
export type View = "Discover" | "My bookings" | "Manage" | "My wishlist" | "My waitlist";
export async function api<T>(
  path: string,
  method = "GET",
  data?: Record<string, string | number>,
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    headers:
      method === "GET"
        ? {}
        : { "Content-Type": "application/json", "X-CSRF-Protection": "1" },
    body: method === "GET" ? undefined : JSON.stringify(data ?? {}),
  });
  if (response.status === 204) return undefined as T;
  const body = await response.json();
  if (!response.ok) throw new Error(body.error?.message || "Request failed.");
  return body;
}
export function price(value: string, quantity = 1) {
  const [whole, fraction = ""] = value.split(".");
  const cents =
    (BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"))) * BigInt(quantity);
  const tail = cents % 100n;
  return (
    "₹" +
    (cents / 100n).toLocaleString("en-IN") +
    (tail ? "." + String(tail).padStart(2, "0") : "")
  );
}
export const when = (s: string) =>
  new Date(s).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
export const localTime = (s: string) =>
  new Date(Date.parse(s) - new Date(s).getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 23);
