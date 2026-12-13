# Requirements and traceability

Source: **Event Ticket Booking System Incubyte Assessment(2).pdf**, four pages,
provided by the user; file ID `file_00000000a74082118f6be7f768017c32`.
Cross-checked in full during planning on 2026-12-11. The PDF is authoritative.
The user supplied the assessment before authorizing the first repository commit.
The local repository had no commits or application files when inspected.

Status legend: PLANNED = not yet implemented; PENDING = verification cannot run;
VERIFIED = evidence identifies an actual passing run. Mapping is not completion.

## PDF functional requirements (pages 1-2)

| ID | Requirement | Implementation milestone/location | Test IDs | Deliverable |
|---|---|---|---|---|
| R01 | REST API; permitted Node.js/TypeScript, Python or Ruby framework | M1 backend, Express/TypeScript | FND-HTTP, FND-BUILD | backend + setup |
| R02 | Persistent database; in-memory alone insufficient | M1 MySQL setup; M3-M6 repositories | DB-MIG, DB-PERSIST | migrations + MySQL evidence |
| R03 | Register/login; token-based protection | M3 auth API + forms | AUTH-REG, AUTH-LOGIN, AUTH-JWT, AUTH-CSRF | API + SPA |
| R04 | Event unique ID, code, name, venue, category, date/time, price, available seats | M4 events schema/service/UI | EVT-FIELDS | events + schema |
| R05 | Admin creates events | M4 events | EVT-CREATE, AUTH-ROLE | POST /api/events |
| R06 | Protected upcoming event list | M4 events | EVT-LIST, AUTH-ROLE | GET /api/events + dashboard |
| R07 | Search name, venue, category, date range, price range | M4 events + UI | EVT-SEARCH | GET /api/events/search |
| R08 | Admin updates/deletes events | M4 events + UI | EVT-EDIT, EVT-DELETE, AUTH-ROLE | PUT/DELETE /api/events/:id |
| R09 | Reject duplicate codes on add/update with clear errors | M4 unique constraint + service | EVT-UNIQUE, RACE-CODE | errors + database constraint |
| R10 | Tickets whole number >=1 and <= available seats | M5 bookings | BOOK-INPUT | booking validation |
| R11 | Invalid bookings leave seats unchanged | M5 transaction | BOOK-REJECT, DB-ROLLBACK | atomic booking |
| R12 | Past event cannot be booked | M5 service + UI | BOOK-TIME, UI-BOOK | eligibility enforcement |
| R13 | Decrease seats; store user/event/tickets/historical total/time/status | M5 booking record | BOOK-RECORD, BOOK-MONEY, RACE-LAST | POST /api/events/:id/book |
| R14 | Admin adds seats, body {seats:50} | M4 inventory | EVT-SEATS, RACE-ADD | POST /api/events/:id/add-seats + UI |
| R15 | Logged-in user views own bookings | M6 query/UI | BOOK-MINE | GET /api/bookings/me |
| R16 | Only owner may cancel, before start, never twice | M6 service | CANCEL-OWNER, CANCEL-TIME, CANCEL-TWICE | POST /api/bookings/:id/cancel |
| R17 | Cancel marks status and restores ticket quantity | M6 transaction | CANCEL-RESTORE, RACE-CANCEL, DB-ROLLBACK | persistent cancellation |
| R18 | React SPA: auth forms, upcoming dashboard, filters, quantity Book control disabled sold-out/started, My Bookings and eligible Cancel, admin CRUD/add-seats controls | M2 design; M3-M6 UI | UI-AUTH, UI-EVENTS, UI-BOOK, UI-MINE, UI-ADMIN, E2E | frontend |
| R19 | HTML5, CSS3, Tailwind, React; attractive responsive good UX | M2/M7 | UI-REVIEW, FND-BUILD | approved design + screenshots |

## PDF process and submission requirements (pages 2-4)

| ID | Requirement | Work/evidence | Deliverable |
|---|---|---|---|
| P01 | Test first; visible Red-Green-Refactor, especially backend; meaningful high coverage | Every functional task: executed RED/GREEN, history, coverage gap review | tests + reports + Git |
| P02 | Clean/readable/maintainable SOLID code; documentation, comments, naming | architecture + reviews + lint/typecheck | source + docs |
| P03 | Frequent descriptive commits narrating development | task/phase/evidence metadata; commit audit | Git history |
| P04 | AI coauthor on every assisted commit; two empty lines before trailer | COMMIT-POLICY tests and history audit | exact trailer format |
| P05 | README "My AI Usage": tools, uses, reflection; discuss AI at interview | README review + user walkthrough | README + interview readiness |
| P06 | Every AI session: native unedited/unconverted history in root prompts/ or public share links; only credentials/PII/local paths redactions; complete copy naming tool if no export/storage | user-managed inventory/final audit; not development blocker | prompts/ or verified links |
| P07 | README explanation, detailed local backend/frontend setup, actual screenshots; test report | M7 clean setup rehearsal and real test outputs | README, screenshots, reports |
| P08 | Fresh repository, first commit after assessment receipt; no adapted prior assessments/copied project code | inspected empty repository; original implementation, history audit | original repository |
| P09 | Public GitHub link OR Git bundle of all committed work; create --all and verify before upload | M7 submission audit and bundle restore if used; PDF upload target is [upload link] | public repository or verified bundle |
| P10 | Optional live deployment link | defer unless requested | optional live site |

## Approved decisions (not additional claims about the PDF)

- Express + TypeScript, React + TypeScript + Tailwind, MySQL 8.0.40/InnoDB; no Docker.
- UTC/offset timestamps. Eligibility strictly before start; inclusive search bounds.
- INR, nonnegative exact prices including free events; totals are server-calculated.
- Trim/uppercase event codes, unique even after soft deletion. Email normalization
  is trim/lowercase. Names/venues use case-insensitive partial search; category is
  normalized exact nonempty text, not an enum; filters combine with AND.
- Soft deletion hides events and blocks new bookings, retains history and allows
  otherwise-valid owner cancellation. No automatic refund/payment subsystem.
- Start-time edits rejected while confirmed bookings exist. Creation sets initial
  inventory; normal metadata PUT cannot overwrite seats. Admin setup is explicit.
- Invalid/repeated booking requests do not have automatic retries/idempotency keys.
- Cookie JWT survives refresh until 30-minute expiry; no refresh-token subsystem.
  Logout revokes all current tokens for that user via authentication version.
- Strict incremental RED/GREEN commits, separate real refactors, no rewritten Git;
  push after GREEN/REFACTOR; approval after milestones except authorized M0 -> M1.
- User owns transcript preservation. Missing DB configuration is allowed during
  independent work; dependent tests remain PENDING, never falsely passed.
- M2 design approval precedes any application UI implementation.

## API contract

JSON responses use public DTO fields only. IDs are UUID strings; times are ISO 8601
with offsets (UTC responses); money is a decimal string, e.g. "250.00".
All event/booking routes require authentication. Admin restrictions are server-side.

| Method/path | Input | Success |
|---|---|---|
| POST /api/auth/register | {email,password} (never role) | 201 public user |
| POST /api/auth/login | {email,password} | 200 public user; HttpOnly JWT cookie |
| POST /api/events | {code,name,venue,category,startsAt,ticketPrice,seatsAvailable} | 201 event (admin) |
| GET /api/events | none | 200 {events:[...]} upcoming, ascending startsAt then id |
| GET /api/events/search | name,venue,category,dateFrom,dateTo,minPrice,maxPrice | 200 {events:[...]} upcoming |
| PUT /api/events/:id | complete editable metadata; excludes id/seats | 200 event (admin) |
| DELETE /api/events/:id | none | 204 soft deletion (admin) |
| POST /api/events/:id/book | {tickets:2} | 201 booking |
| POST /api/events/:id/add-seats | {seats:50} | 200 event (admin) |
| GET /api/bookings/me | none | 200 {bookings:[...]} latest first |
| POST /api/bookings/:id/cancel | none | 200 cancelled booking |

Supporting additions: GET /api/auth/me -> public user; POST /api/auth/logout ->
204 + cookie removal/revocation; GET /health -> liveness only, not DB readiness.
Errors: {error:{code,message,fields?}}. 400 validation, 401 authentication,
403 authorization, 404 missing/deleted event, 409 duplicate/inventory/state conflict.
Booking DTO: id,userId,eventId,tickets,unitPrice,totalPrice,bookedAt,status,cancelledAt;
My Bookings also includes public event metadata and current cancellation eligibility.

No requirement is unmapped. Implementation/test status is maintained in TASKS.md;
complete mapping alone does not mean complete functionality or submission readiness.
