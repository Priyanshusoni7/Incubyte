# Box Office

Box Office is an event-ticket marketplace for customers and event organizers. Customers discover events, book available seats and manage their tickets. Organizers publish events and see how sales, cancellations and remaining inventory affect each listing.

## Live Deployment

**[Explore Box Office](https://carefree-courage-production-2d20a8c4.up.railway.app)**

The application is deployed on Railway with a persistent MySQL database. The frontend and backend are served through a single application service.

## What you can do

| Area | Capabilities |
|---|---|
| Customer booking | Register, sign in, search upcoming events by name, venue, category, dates and price, choose a quantity, view personal bookings and cancel before an event starts. |
| Event management | Administrators create, edit and soft-delete events, enforce unique event codes and add inventory. Booking and cancellation update inventory atomically. |
| Discovery and engagement | Detail pages, category browsing, availability indicators and lightweight recommendations help customers find alternatives. A private wishlist keeps saved listings current. |
| Sold-out events | A separate FIFO waitlist offers released seats in join order. Customers can leave or claim an opportunity. The application refreshes notices on focus and every 15 seconds. |
| After booking | Confirmation records the purchase reference and historical total. Customers can print a digital pass with a reference QR or save it as PDF. Cancelled passes retain their history. |
| Business analytics | Admins can inspect retained revenue, confirmed bookings, tickets sold, cancellations, occupancy, event rankings and daily activity from actual booking records. |

## Architecture and stack

```mermaid
flowchart TD
  Browser["Customer or administrator browser"] -->|Page and assets| Express["Express HTTP server"]
  Express --> SPA["Vite-built React and Tailwind SPA"]
  Browser -->|Same-origin API| Middleware["Origin, CSRF and JSON checks"]
  Middleware --> Auth["Authentication and role checks"]
  Auth --> Events["Event management and discovery"]
  Auth --> Tickets["Booking, cancellation and waitlist"]
  Auth --> Market["Wishlist and analytics"]
  Auth -->|Users and session versions| DB[(MySQL InnoDB)]
  Events --> DB
  Tickets -->|Transactions and row locks| DB
  Market --> DB
```

React, TypeScript and Tailwind run in the browser. One Node.js/Express application serves the built frontend and REST API. It uses parameterized SQL through mysql2. Passwords use Argon2id. Login sets a 30-minute HttpOnly JWT cookie; protected requests verify claims and check the current user in MySQL. Inventory operations lock the event row before changing seats, bookings or queue membership.

## Local setup

1. Install Node.js 24.15.x with npm, Git, and MySQL 8.0.40 with InnoDB. Clone the repository and enter it.

   ```powershell
   git clone https://github.com/Priyanshusoni7/Incubyte.git
   cd Incubyte
   npm ci
   Copy-Item .env.example .env
   ```

2. Create an empty application schema (for example, `incubyte1`) and a separate `incubyte1_test` schema. Grant your local application account table and migration privileges on those schemas. Set these values in the ignored local `.env`:

   | Settings | Local values |
   |---|---|
   | `NODE_ENV`, `PORT`, `APP_ORIGIN` | `development`, `3000`, `http://127.0.0.1:3000`. Open this exact origin in the browser. |
   | `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` | Your MySQL connection settings. |
   | `DB_NAME`, `DB_TEST_NAME` | Application schema and `incubyte1_test`, respectively. |
   | `JWT_SECRET` | Generate locally with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`. Keep the value private. |
   | `JWT_ISSUER`, `JWT_AUDIENCE` | `incubyte-ticket-booking`, `incubyte-ticket-booking-web`. |

3. Start with an empty application database. Startup applies the numbered SQL migrations before serving requests. Migration 006 inserts five sample events. Restarts skip recorded migrations. Existing manually initialized local databases retain their manual workflow. Production refuses to modify a populated database without migration history.

4. From the repository root, initialize the dedicated test schema, build the frontend and backend, then start Express.

   ```powershell
   npm run migrate:test
   npm run build
   npm start
   ```

5. Open [Box Office locally](http://127.0.0.1:3000). Register through **Create an account**. To access **Manage**, register your own account first, then run the following in the **application schema** with your registered email. Verify one row changed and refresh the page.

   ```sql
   UPDATE users SET role = 'ADMIN'
   WHERE email = 'your-registered-email@example.com';
   ```

## Testing

```powershell
npm run check
npm run test:db
npm run audit:commits
```

The first command typechecks, lints, builds and runs the database-independent suite. The second runs real MySQL integration tests. The third validates attribution and TDD evidence in Git history.

[Comprehensive test report](TEST_REPORT.md) · [Requirement and API mapping](REQUIREMENTS.md)

## Development approach

I mapped the assessment requirements to API contracts and testable business rules, then divided the work into foundation, authentication, event management, booking and frontend milestones. We recorded failing feature tests in RED commits, implemented the corresponding behavior in GREEN commits and refactored where warranted. Once the core journeys worked, I selected extensions that addressed concrete customer and organizer needs, including released-seat allocation, printable tickets and revenue reporting.

## My AI Usage

I used ChatGPT for requirement analysis, ideation, product strategy and prompt engineering. It helped me weigh feature ideas, establish constraints and turn decisions into implementation instructions. I used OpenAI Codex for implementation, frontend development, automated testing, debugging and technical documentation. I directed the work, selected features, approved decisions and personally reviewed application behavior.

Separating planning from implementation gave Codex a defined scope and reduced ambiguity and unnecessary development. Human verification mattered: the auth tests supplied a signing secret and used an initialized test schema, while my first local registration attempt used an empty application schema. Reviewing that failure exposed a setup gap that passing tests alone could not catch. The setup instructions now distinguish the two databases and require an explicit browser origin and signing secret.

### AI Conversation Records

The conversation records used throughout the development of Box Office are available below:

- [ChatGPT Conversation — Planning, Strategy and Prompt Engineering](prompts/ChatGPT_Conversation.txt)
- [Codex Conversation — Implementation, Testing and Development](prompts/Codex_Conversation.txt)

## Screenshots

### Event Discovery

![Event Discovery](reports/screenshots/Dashboard_1.png)

![Explore Events](reports/screenshots/Dashboard_2.png)

### Event Details

![Event Details](reports/screenshots/Event.png)

### Ticket Booking

![Ticket Booking](reports/screenshots/Booking.png)

### My Bookings

![My Bookings](reports/screenshots/My_bookings.png)

### Wishlist

![Wishlist](reports/screenshots/Wishlist.png)

### Smart Waitlist

![Waiting List](reports/screenshots/waiting_list.png)

### Admin Dashboard

![Admin Dashboard](reports/screenshots/Admin_2.png)

### Sign In

![Sign In](reports/screenshots/sign_in.png)
