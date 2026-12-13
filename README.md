# Box Office — Event Ticket Booking

A React and TypeScript ticketing application backed by Express and MySQL. Sign in to search upcoming events, choose a ticket quantity, review your bookings or cancel before the event starts. Administrators can create, edit and remove events and add seats.

## Run locally

Use Node 24.15.x and MySQL 8.0.40 with InnoDB. Run all commands from the repository root.

1. Create an empty application schema and a separate schema named `incubyte1_test`. Give your local database account access to those two schemas.
2. Copy `.env.example` to `.env`. Fill in the MySQL host, port, user, password and schema names. Set `PORT=3000`, `APP_ORIGIN=http://localhost:3000` and a random `JWT_SECRET` of at least 32 bytes. Generate one locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
3. In MySQL Workbench select your **empty application schema** and execute all numbered SQL files in `backend/migrations/` in numeric order, once. The test migration command below targets only the dedicated test schema.
4. Install dependencies, migrate the test schema, build both applications and start the server.

```powershell
npm ci
npm run migrate:test
npm run build
npm start
```

Open [Box Office](http://localhost:3000) using the same origin configured above. Express serves both the API and the compiled React application. After frontend changes, run `npm run build:web` and reload. After backend changes, rebuild and restart.

### Administrator access

Register your own account through the application. In the application schema, run the statement below with your registered email, verify that exactly one row changed, and reload the application.

```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'your-registered-email@example.com';
```

## Behavior

- Search combines name, venue, category, time range and INR price range. Sold-out events remain visible.
- Booking stores the price at purchase. Booking and cancellation acquire the event row lock and commit the booking record and inventory change together. Cancellation restores tickets once. Soft deletion retains booking history.
- Passwords use Argon2id. Login sets an HttpOnly cookie containing a signed 30-minute JWT. Protected requests check the current database role and authentication version. Logout revokes existing sessions.
- See [API contracts](REQUIREMENTS.md), [architecture](ARCHITECTURE.md) and the [feature-level test evidence](reports/tdd/).


## Marketplace and digital tickets

- **Discover and save.** Browse by category or combine search filters. Each event has a linkable detail page with its schedule, venue, pricing and organizer-supplied description and highlights. A user/event composite key keeps saved events private and prevents duplicates. Saved events show live inventory, including unavailable listings.
- **Book and take your pass.** Confirmation shows the purchase reference, quantity and historical total. Open the digital ticket from confirmation or My bookings. Its QR encodes the booking reference locally. Use Print ticket and choose Save as PDF for a downloadable copy. Cancelled passes are labelled and omit the QR.
- **Understand demand.** Admin analytics aggregate confirmed revenue, ticket sales, available inventory, cancellations, occupancy and daily booking activity from MySQL. Revenue uses the price recorded at purchase. Daily figures group bookings by UTC booking date and show revenue still confirmed.
- **Discovery rules.** Featured placement uses the earliest available event. Five or fewer remaining seats show limited availability; five or more confirmed ticket sales over the previous 24 hours qualify an otherwise available listing as selling fast. Similar listings favor the same category. Recommendations use confirmed booking categories without external services.
- **Sample catalog.** Migration 006 adds five clearly identified sample listings with future dates in music, workshops, culture, comedy and film. Existing installations with migrations 001–003 applied should run only 004–006 in numeric order on the application schema. Test schemas use the existing test migration command.

## Verification

Run `npm run check` for type checking, lint, the production build and unit tests. Run `npm run test:db` after migrating the dedicated test schema. Run `npm run audit:commits` for the full-history audit. See the [test report](reports/verification.md).

## My AI Usage

I used Codex in ChatGPT Work Mode for requirement mapping, feature tests, implementation, debugging and verification. The Git history records failing feature tests before their implementations. AI assistance helped identify concurrency cases such as two buyers requesting the last seat. One generated verification command ran Vitest outside npm and broke three database preflight tests. Running through npm restored their expected environment and all three passed. Complete conversation preservation is managed separately by the assessment author.
## Screenshots

These screenshots document the original booking journey. Updated marketplace and pass screenshots await visual review.

![Discover events on desktop](reports/screenshots/discovery.png)

[Sign in](reports/screenshots/sign-in.png) · [Administrator controls](reports/screenshots/admin.png) · [My bookings](reports/screenshots/bookings.png) · [Mobile discovery](reports/screenshots/mobile.png)
## Sold-out event waitlist

Join a sold-out event from discovery or event details, then open **My waitlist** to see your position, leave, or claim a seat. An in-app notice refreshes every 15 seconds and when the window regains focus. When cancellations or an admin seat addition release inventory, the earliest members have priority for one ticket each. Surplus seats remain open to other buyers. Priority lasts until booking, leaving, event removal or event start.

The queue uses a unique user/event membership and a database sequence for ordering. Joining, leaving and booking serialize on the same event row lock. A successful booking consumes membership in the inventory transaction. For an existing installation through migration 006, apply only `backend/migrations/007_event_waitlist.sql` to the application schema.
