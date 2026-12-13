# Architecture and decisions

## Shape
One repository with backend/ and frontend/. Express routes validate inputs and call
feature services (auth/events/bookings); services own rules and transactions;
focused repositories own SQL. No microservices, Redis, containers or generic ORM.
Use manual composition and inject a clock where time decisions need deterministic
tests. Use supported Node LTS; initial environment is Node 24.15.0/npm 11.12.1.

Runtime dependencies are introduced only when used: Express, mysql2, validation,
maintained JWT/password-hashing libraries. React/Vite/Tailwind arrive after the M2
design gate. Testing: Vitest, Supertest, React Testing Library, Playwright. CI runs
native Node and MySQL, without Docker service containers. Pin dependency lockfile.

Express was chosen over NestJS (more framework ceremony) and FastAPI (second
language). Direct SQL exposes transaction behavior clearly for this small domain.

## MySQL schema (planned; real migration verification requires connectivity)
Target MySQL 8.0.40 with InnoDB and utf8mb4. Store DATETIME(3) in UTC and set the connection timezone to UTC.
UUIDs CHAR(36) ASCII/binary. Explicit collation/normalization for business keys.

| Table | Columns and constraints |
|---|---|
| users | id PK; email VARCHAR(254) normalized unique; password_hash VARCHAR(255); role USER/ADMIN; auth_version INT UNSIGNED default 0; created_at,updated_at |
| events | id PK; code VARCHAR(64) normalized unique with binary comparison; name/venue VARCHAR(200); category VARCHAR(80); starts_at DATETIME(3); ticket_price DECIMAL(12,2) >=0; seats_available INT >=0; deleted_at nullable; created_at,updated_at |
| bookings | id PK; user_id/event_id FK RESTRICT; tickets INT >0; unit_price DECIMAL(12,2) >=0; total_price DECIMAL(22,2) >=0; booked_at; status confirmed/cancelled; cancelled_at nullable |

Indexes: unique users(email), events(code); events(deleted_at,starts_at,id);
bookings(user_id,booked_at,id), bookings(event_id,status). No premature full-text
indexes. All writes validate length/numeric bounds, and DB constraints backstop
rules. Money enters/exits as decimal strings; calculate exactly, never float-multiply.
Price precision and total width cover the bounded INT quantity without overflow.

Numbered SQL migrations are tracked in a schema_migrations ledger. Never edit an
applied migration. MySQL DDL can implicitly commit: recovery is explicit, not a
claimed transactional rollback. Schema and transaction integration tests stay
PENDING until the user provides a dedicated MySQL test database.

## Transactions and concurrency
Use mysql2 pooled connections. Each operation checks out one connection, sets
READ COMMITTED, begins, reads indexed event FOR UPDATE, validates current state
and current clock after locking, performs all writes, commits, finally releases.
On any failure explicitly roll back the whole transaction before releasing.
Cancellation locks event then booking and rechecks owner/status/start time.
Read the booking's event ID to find the event, then re-read locked booking state.
All inventory-changing operations and relevant admin edits acquire the event lock.
Unique indexes arbitrate concurrent duplicate codes/emails; map errors clearly.
Do not hold transactions open across user/network interactions. Bound lock waits;
do not automatically retry ambiguous commits or non-idempotent HTTP requests.
Concurrency evidence needs actual separate MySQL connections, not JS mocks.

## Authentication and security
Argon2id password hashes; public registration cannot set role. Provision admin via
an explicit setup operation with user-supplied credentials, never a fixed password.
30-minute signed JWT contains sub, issuer, audience, expiry and auth version.
Read current user/role/version on protected requests; allowlist JWT algorithm.
Production cookie is host-only, HttpOnly, Secure, SameSite=Lax, Path=/, Max-Age
matching expiry. localhost development is the sole permitted Secure=false mode.
No JWT in localStorage/sessionStorage. GET /api/auth/me restores auth after reload.
Logout increments auth_version and clears cookie, invalidating all that user's
tokens (deliberate simplicity trade-off); no refresh-token subsystem.

Serve SPA/API same-origin; Vite proxy in development. State-changing requests must
have the configured exact Origin, custom X-CSRF-Protection header and appropriate
JSON Content-Type; reject missing/untrusted Origin and simple form payloads.
Login/logout also receive CSRF protection. SameSite alone is not the CSRF defense.
API tests/clients explicitly provide the allowed Origin/header. Bound input/body
sizes, rate-limit login, use safe errors and parameterized SQL; do not log secrets.

## Configuration
.env is private/ignored; .env.example has blank credential placeholders. Missing DB
configuration does not prevent independent tests or liveness; DB commands return
an explicit pending status/nonzero exit, never a success. No DB connection at import.
Use a separate dedicated test database. Never reset/migrate an existing user's
database automatically or use production credentials in tests.

## Frontend (design pending M2)
Auth screens, event discovery/filters, quantity booking control, My Bookings,
admin event editor/seat addition. Show loading/errors/empty states and stale-data
conflicts. Disable invalid actions but always enforce rules again on the server.
Design approval covers desktop/mobile layouts, navigation and accessibility before
React application components are implemented. All API routes/errors in REQUIREMENTS.md.

## Out of scope
Payments/refunds, assigned seats, email, refresh tokens, Docker, distributed locks,
microservices, copied templates containing project logic. Deployment is optional.
