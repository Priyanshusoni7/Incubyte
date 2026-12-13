# Box Office — final test report

**13 December 2026 · Application revision 9bfdbd1 · Windows, Node 24.15.0, Vitest 4.1.12, MySQL 8.0.40 / InnoDB**

## Results

| Complete suite | Run | Passed | Failed | Skipped | Duration |
|---|---:|---:|---:|---:|---|
| Unit, HTTP, jsdom and Git fixtures | 23 | 13 | 10 | 0 | 3.71 s from reporter start to last recorded suite end |
| MySQL-backed integration | 16 | 16 | 0 | 0 | 3.81 s runner wall time |
| **Total unique cases** | **39** | **29** | **10** | **0** | Suites ran concurrently |

All ten failures stopped at temporary repository initialization before the policy assertion. The repository history audit independently passed on 35 commits. Build and TypeScript checks passed. ESLint initially flagged two jsdom globals; after qualifying them through globalThis, lint passed on one rerun and all five affected frontend scenarios passed in 1.63 s.

## Final disposition

All **39 unique cases passed** after one targeted terminal retry of the 10 Git-hook fixtures (5.36 s). Final unresolved failures: 0. Skipped: 0. The first-run failures and timing remain recorded above; reruns are excluded from the unique-case total.

## Method and reproduction

Run from the repository root after configuring the dedicated test schema as described in the [README](README.md).

~~~powershell
npm ci
npm run migrate:test
npm run check
npm run test:db
npm run audit:commits
~~~

The final run executed the component commands for typecheck, lint and build separately. Unit results were captured with `npm exec -- vitest run tests/unit --reporter=json --outputFile=node_modules/.box-unit.json`. npm supplies the executable path required by the child-process preflight tests. Build first so the frontend asset test can request the actual compiled bundle.

Vitest executes feature-level expectations. Supertest exercises HTTP routes and cookies; jsdom and Testing Library exercise the React interface with controlled fetch responses. Database tests use independent MySQL connections, isolated fixture IDs, actual SQL constraints and targeted cleanup. The database runner verifies separate application and designated test settings. Credentials and JWT keys are excluded. Git policy tests create disposable local repositories with the project's hook.

## Case inventory

Each row is one runner case. A passing multi-step case completed every assertion. Fixture errors mean the policy assertion was never reached.

### codex-attribution.test.mjs

| Case | Expected behavior | Actual result |
|---|---|---|
| accepts the Codex profile email for a new commit | Accept current Codex trailer | PASS — assertions met |
| rejects the legacy Codex email for a new commit | Reject legacy address on new messages | PASS — assertions met |

### commit-policy.test.mjs

| Case | Expected behavior | Actual result |
|---|---|---|
| missing attribution | Reject missing co-author | PASS on terminal retry; first run failed at git init |
| wrong spacing | Reject incorrect trailer spacing | PASS on terminal retry; first run failed at git init |
| wrong attribution address | Reject wrong email | PASS on terminal retry; first run failed at git init |
| empty subject description | Reject empty description | PASS on terminal retry; first run failed at git init |
| missing TDD metadata | Reject missing task/phase/evidence | PASS on terminal retry; first run failed at git init |
| documentation commit | Accept valid docs commit | PASS on terminal retry; first run failed at git init |
| RED commit | Accept RED with failure evidence | PASS on terminal retry; first run failed at git init |
| rejects GREEN without a preceding RED in the same task | Reject orphan GREEN | PASS on terminal retry; first run failed at git init |
| rejects evidence missing from the proposed commit | Reject absent evidence blob | PASS on terminal retry; first run failed at git init |
| rejects a GREEN commit backed only by a failing test report | Reject GREEN with failure evidence | PASS on terminal retry; first run failed at git init |

### db-preflight.test.mjs

| Case | Expected behavior | Actual result |
|---|---|---|
| handles incomplete settings before connecting | Missing config gives PENDING, exit 2 | PASS — assertions met |
| handles invalid port before connecting | Invalid port reported, exit 1 | PASS — assertions met |
| handles application schema as test target before connecting | Unsafe schema reported, exit 1 | PASS — assertions met |

### frontend.test.mjs

| Case | Expected behavior | Actual result |
|---|---|---|
| serves the React entry page and its JavaScript bundle at the public origin | HTML mount and referenced JS asset resolve | PASS — assertions met |

### http.test.mjs

| Case | Expected behavior | Actual result |
|---|---|---|
| reports process liveness while the database is unconfigured | Health returns 200 and ok | PASS — assertions met |
| returns a JSON error for an unknown API route | Unknown API returns structured 404 | PASS — assertions met |

### ticket-experience.test.mjs

| Case | Expected behavior | Actual result |
|---|---|---|
| reviews the selected quantity and total before booking and announces an inventory conflict | Review two tickets and total, send CSRF header only on confirmation, announce conflict | PASS — assertions met |
| lets a customer keep a booking after opening cancellation confirmation | Keep booking closes dialog without mutation | PASS — assertions met |
| product journey: opens event details and offers a wishlist action | Details show venue and save control | PASS — assertions met |
| product journey: a successful booking opens a confirmation and printable pass | Success opens confirmation, pass reference and print control | PASS — assertions met |
| waitlist: provides a dedicated customer destination separate from saved events | Separate waitlist heading and empty state | PASS — assertions met |

### MySQL / auth

| Case | Expected behavior | Actual result |
|---|---|---|
| registers a normalized user once, stores a hash, restores login and revokes the cookie on logout | 201 normalized public account, hashed password, duplicate 409, bad login 401, secure cookie properties and revoked session after logout | PASS — assertions met |
| rejects an anonymous session lookup | Anonymous lookup returns 401 | PASS — assertions met |
| rejects registration with an administrator role | Registration with ADMIN field returns 400 | PASS — assertions met |
| rejects login from an untrusted origin and login without the CSRF header | Untrusted origin and missing header each return 403 | PASS — assertions met |

### MySQL / bookings

| Case | Expected behavior | Actual result |
|---|---|---|
| stores the exact historical price and restricts booking history and cancellation to the owner | Three tickets at 0.10 retain total 0.30 after edit and soft delete; guest denied; simultaneous cancels give 200/409 and one restoration | PASS — assertions met |
| rejects invalid quantities and started events without changing inventory | Reject zero, negative, fractional, string, excess and past-start requests; late cancellation leaves inventory intact | PASS — assertions met |
| sells the final seat to one of two concurrent buyers | Two buyers competing for last seat produce 201 and 409; one row persisted and zero seats remain | PASS — assertions met |
| marketplace: event details return current price and availability | Protected detail returns current price, category and four seats | PASS — assertions met |
| marketplace: wishlist is idempotent, private and reflects live inventory | Repeated save yields one private record; quantity reflects booking; removal clears it | PASS — assertions met |
| marketplace: admin analytics separate retained revenue and cancelled tickets | User denied; admin sees 0.20 revenue, one confirmed booking, one cancelled booking, two tickets and 40% occupancy | PASS — assertions met |
| waitlist: cancellation releases one opportunity in join order and duplicate joins preserve position | Duplicate joins preserve positions; cancellation opens first opportunity; later member cannot claim ahead | PASS — assertions met |
| waitlist: added seats reach the next customer when the first leaves | Admin adds one seat; member behind cannot book until first leaves; final seat count zero | PASS — assertions met |

### MySQL / connection

| Case | Expected behavior | Actual result |
|---|---|---|
| connects to the dedicated test schema | Dedicated schema and MySQL major version 8 confirmed | PASS — assertions met |

### MySQL / events

| Case | Expected behavior | Actual result |
|---|---|---|
| requires a session to list and search upcoming events | Anonymous listing and search each return 401 | PASS — assertions met |
| enforces admin writes, normalized uniqueness, discovery filters and soft deletion | Ordinary creation denied; normalized duplicate create/update conflicts, free price, combined search and inclusive boundaries, metadata edit, seat addition, soft deletion and permanent code uniqueness verified | PASS — assertions met |

### MySQL / migrations

| Case | Expected behavior | Actual result |
|---|---|---|
| applies a numbered migration once and preserves its data on the next run | Numbered migration creates table once; independent rerun retains inserted sentinel | PASS — assertions met |

## Recorded TDD cycles

Each pair links the saved failing and passing execution evidence. RED failures are intentional observations before implementation. GREEN runs are scoped to the recorded command. No separately labelled REFACTOR commit appears in this history.

| Task | RED commit and report | GREEN commit and report |
|---|---|---|
| M1.2 | [c217ea4](reports/tdd/M1.2-red.txt) | [446dc2c](reports/tdd/M1.2-green.txt) |
| M1.3 | [14cbed4](reports/tdd/M1.3-red.txt) | [994a405](reports/tdd/M1.3-green.txt) |
| M1.4 | [9b3790e](reports/tdd/M1.4-red.txt) | [c0fd799](reports/tdd/M1.4-green.txt) |
| M1.5 | [7adc3e6](reports/tdd/M1.5-red.txt) | [a1703ae](reports/tdd/M1.5-green.txt) |
| M1.3b | [f21551d](reports/tdd/M1.3b-red.txt) | [19cefab](reports/tdd/M1.3b-green.txt) |
| M1.6 | [2404387](reports/tdd/M1.6-red.txt) | [2790e05](reports/tdd/M1.6-green.txt) |
| M1-attribution | [384cec7](reports/tdd/M1-attribution-red.txt) | [e1522cc](reports/tdd/M1-attribution-green.txt) |
| M3-auth | [daa9fb7](reports/tdd/M3-auth-red.txt) | [00c1ea8](reports/tdd/M3-auth-green.txt) |
| M4-events | [e48a6de](reports/tdd/M4-events-red.txt) | [8954243](reports/tdd/M4-events-green.txt) |
| M5-bookings | [41bc6d4](reports/tdd/M5-bookings-red.txt) | [8c24c50](reports/tdd/M5-bookings-green.txt) |
| UI | [94673d3](reports/tdd/UI-red.txt) | [5557bb3](reports/tdd/UI-green.txt) |
| UI-redesign | [0f18117](reports/tdd/UI-redesign-red.txt) | [d1c155b](reports/tdd/UI-redesign-green.txt) |
| marketplace | [48c6489](reports/tdd/marketplace-red.txt) | [216a18f](reports/tdd/marketplace-green.txt) |
| product-ui | [4375d7b](reports/tdd/product-ui-red.txt) | [5082211](reports/tdd/product-ui-green.txt) |
| waitlist | [660d1ea](reports/tdd/waitlist-red.txt) | [9bfdbd1](reports/tdd/waitlist-green.txt) |

## Historical failures and corrections

| Unexpected incident | Cause and correction | Recorded retry evidence |
|---|---|---|
| Staged RED report failed whitespace validation | Removed one trailing blank line, preserved failure output and restaged. | One corrected RED commit followed. |
| Three preflight cases failed outside npm | The child process received an undefined npm executable. The handoff was changed to npm exec. | One targeted retry passed all three. |
| Local registration failed | Missing allowed origin rejected the mutation. After setting origin and signing configuration, the empty application schema raised ER_NO_SUCH_TABLE. Applied the migrations to the application schema. | Verified schema and lookup; exact user retry count unrecorded. |
| Browser journey fixture cleanup failed | The application normalized an event code. Cleanup previously used its original case. Matched the normalized code and removed only fixture data. | One recorded repeat completed journey and cleanup. |
| Final lint and temporary Git fixtures | Two browser globals needed explicit qualification. Git test setup could not initialize temporary repositories in the managed shell. | One successful lint retry. Git retry is recorded separately when executed outside the restricted shell. |

Evidence files record selected executions rather than every command ever run. Total lifetime retry counts and unrecorded failures cannot be reconstructed. Intentionally filtered development runs and repeated checks are excluded from the 39-case inventory.

## Coverage and limits

No line, branch, statement or function coverage percentage was measured. Real concurrent HTTP requests and durable database assertions test final-seat and double-cancellation behavior. The [earlier verification record](reports/verification.md) documents a separate two-connection lock/rollback probe and a Chrome customer/admin journey. Neither is counted as an additional final-suite case.

There is no systematic fault injection between every booking write, exhaustive concurrency schedule, JWT claim mutation matrix, load benchmark, physical printer or QR scanner test, screen-reader audit or final-layout browser matrix. DOM-level pass tests check reference and print controls. Analytics tests assert selected event totals rather than every trend bucket. No new browser run was performed for this report.
