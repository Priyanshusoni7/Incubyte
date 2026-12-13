// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const event = { id: 'ev-1', code: 'JAZZ', name: 'Jazz at the Riverfront', category: 'Music',
  startsAt: '2099-09-08T13:30:00Z', venue: 'Riverfront Hall', ticketPrice: '125.50', seatsAvailable: 4 };
const booking = { ...event, id: 'bk-1', tickets: 2, totalPrice: '251.00', status: 'confirmed', canCancel: true };
let writes;

beforeEach(async () => {
  vi.resetModules();
  globalThis.history.replaceState(null,'','/');
  globalThis.document.body.innerHTML = '<div id="root"></div>';
  writes = [];
  vi.stubGlobal('fetch', vi.fn(async (path, options = {}) => {
    if (options.method === 'POST') {
      writes.push({ path, options });
      return Response.json({ error: { message: 'Availability has changed.' } }, { status: 409 });
    }
    if (path === '/api/events/ev-1') return Response.json(event);
    if (path === '/api/waitlist') return Response.json({entries:[]});
    if (path === '/api/wishlist') return Response.json({events:[]});
    if (path === '/api/auth/me') return Response.json({ email: 'reader@example.test', role: 'USER' });
    if (path === '/api/bookings/me') return Response.json({ bookings: [booking] });
    return Response.json({ events: [event] });
  }));
  await import('../../frontend/main.tsx');
  await screen.findByRole("link",{name:/view details/i});
});
afterEach(() => vi.unstubAllGlobals());

it('reviews the selected quantity and total before booking and announces an inventory conflict', async () => {
  fireEvent.change(screen.getByRole('spinbutton', { name: /tickets/i }), { target: { value: '2' } });
  fireEvent.click(screen.getByRole('button', { name: /book tickets|review booking/i }));
  const dialog = await screen.findByRole('dialog');
  expect(writes).toHaveLength(0);
  expect(dialog.textContent).toContain(event.name);
  expect(dialog.textContent).toMatch(/251(?:\.00)?/);
  fireEvent.click(within(dialog).getByRole('button', { name: /confirm booking/i }));
  expect((await screen.findByRole('alert')).textContent).toContain('Availability has changed.');
  expect(writes[0].options.headers['X-CSRF-Protection']).toBe('1');
  expect(JSON.parse(writes[0].options.body)).toEqual({ tickets: 2 });
});

it('lets a customer keep a booking after opening cancellation confirmation', async () => {
  fireEvent.click(screen.getByRole('button', { name: /my bookings/i }));
  fireEvent.click(await screen.findByRole('button', { name: /cancel booking/i }));
  const dialog = await screen.findByRole('dialog');
  expect(dialog.textContent).toContain(event.name);
  fireEvent.click(within(dialog).getByRole('button', { name: /keep booking/i }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(writes).toHaveLength(0);
});

it('product journey: opens event details and offers a wishlist action', async () => {
  fireEvent.click(screen.getByRole('link', {name: /event details|view details/i}));
  expect(await screen.findByRole('button', {name: /save event|remove from wishlist/i})).toBeDefined();
  expect(screen.getByText(event.venue)).toBeDefined();
});

it('product journey: a successful booking opens a confirmation and printable pass', async () => {
  const previous = globalThis.fetch;
  vi.stubGlobal('fetch', (path, options) => path === '/api/events/ev-1/book'
    ? Promise.resolve(Response.json({...booking,eventId:event.id,tickets:1,totalPrice:event.ticketPrice}))
    : previous(path,options));
  fireEvent.click(screen.getByRole('button', {name:/book tickets|review booking/i}));
  fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button',{name:/confirm booking/i}));
  expect(await screen.findByRole('heading',{name:/booking confirmed/i})).toBeDefined();
  fireEvent.click(screen.getByRole('button',{name:/view digital ticket/i}));
  expect(await screen.findByText(booking.id)).toBeDefined();
  expect(screen.getByRole('button',{name:/print ticket/i})).toBeDefined();
});

it('waitlist: provides a dedicated customer destination separate from saved events', async () => {
  fireEvent.click(screen.getByRole('button', {name: /^my waitlist$/i}));
  expect(await screen.findByRole('heading', {name: /^my waitlist$/i})).toBeDefined();
  expect(await screen.findByText(/not on any waitlists|no waitlisted events/i)).toBeDefined();
});
