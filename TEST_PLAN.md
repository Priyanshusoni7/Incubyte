# Test strategy and evidence

All tests below are plans until executed. TASKS.md distinguishes VERIFIED, PENDING
and NOT STARTED. Use only the ignored local configuration for authenticated MySQL checks. Unit/HTTP/tooling
checks can proceed; real migrations/persistence/transaction/race tests cannot.

## Test layers and IDs
| IDs | Cases and expected observable behavior |
|---|---|
| FND-HTTP | JSON liveness endpoint, missing route handling; no claim of database readiness |
| FND-CONFIG | Missing/partial DB settings reported pending; valid port parsing; invalid ports rejected; no credentials echoed |
| FND-BUILD | Typecheck, lint, backend build; frontend checks only after UI approval |
| COMMIT-POLICY | Valid trailer accepted; absent/wrong email/spacing rejected; functional task/phase/evidence required; GREEN needs earlier RED; refactor follows GREEN; docs/setup accepted honestly; real git-history audit |
| DB-MIG | Fresh database migrates; repeat run does not reapply; failed migration not marked applied; applied checksum changes rejected; constraints exist |
| DB-PERSIST | Data survives app/connection restart; no memory-only substitute |
| AUTH-REG | Valid account persists hash not plaintext; duplicate normalized email, malformed data, mass-assigned ADMIN rejected |
| AUTH-LOGIN | Valid login cookie; wrong password/unknown user safe errors; throttle; no hash returned |
| AUTH-JWT | Missing/tampered/expired/wrong issuer/audience/algorithm/revoked token rejected; page-refresh user restore; logout revokes all current tokens |
| AUTH-CSRF | Mutations including auth reject missing/untrusted Origin/header, unsafe content types; allowed request works; cookie flags checked |
| AUTH-ROLE | Every event/booking endpoint rejects anonymous calls; four admin operations reject ordinary users; current server role is authoritative |
| EVT-FIELDS | All required fields, blank/length/date/precision/negative price or seats/overflow/malformed UUID, free events |
| EVT-CREATE,EVT-UNIQUE | Create; normalized duplicate create/update clear conflict; updating own unchanged code allowed; deleted codes remain reserved |
| EVT-LIST,EVT-SEARCH | Only undeleted future events; all five filters independently/combined; inclusive bounds; reverse/invalid ranges; partial case-insensitive matches; empty results; deterministic ordering |
| EVT-EDIT,EVT-DELETE | Metadata edits; forbidden seat overwrite; confirmed booking blocks start edit; soft deletion retains history, blocks new booking, allows eligible cancellation |
| EVT-SEATS | Admin adds positive whole quantity; invalid/overflow inputs change nothing |
| BOOK-INPUT,BOOK-REJECT | Missing/null/string/fraction/zero/negative/excess quantity rejected with unchanged seats; exact available amount succeeds |
| BOOK-TIME | Just before/exactly at/after start; recheck after lock wait; no sleep-based unit tests |
| BOOK-RECORD,BOOK-MONEY | Required stored fields; 0.10 x 3 = 0.30 exactly; free booking; later event price edits do not change booking total |
| BOOK-MINE | Only own confirmed/cancelled bookings; other users' records never leak |
| CANCEL-OWNER,CANCEL-TIME,CANCEL-TWICE,CANCEL-RESTORE | Owner only, including admin non-owner denied; before/at/after start; second cancellation rejected; exact once-only seat restoration |
| DB-ROLLBACK | Failure between inventory and booking/status writes leaves both unchanged; connection cleanup on errors |
| RACE-CODE | Simultaneous duplicate codes: one success and one clear conflict |
| RACE-LAST | Two independent connections compete for final seat: one booking; seats never negative |
| RACE-ADD | Booking/add-seats overlap preserves exact inventory |
| RACE-CANCEL | Concurrent cancellations restore seats once; cancellation/booking overlap consistent |
| RACE-EDIT | Booking versus price/date edits or deletion observes one coherent serialized outcome |
| UI-AUTH,UI-EVENTS,UI-BOOK,UI-MINE,UI-ADMIN | Form feedback, filters, quantity selection, disabled sold-out/started controls, eligible cancellation, admin controls, loading/errors |
| E2E | Real-browser registration/login/refresh/book/list/cancel and admin journeys with real MySQL |
| UI-REVIEW | Desktop/mobile visuals, keyboard/focus, readable contrast, responsive empty/error states; final screenshots |

## Execution rules
- Write tests first; run to prove the expected missing behavior, then commit RED.
- Implement only that behavior, run targeted and available full suite, commit GREEN.
- Refactor only when useful; rerun checks, commit separately, push after each cycle.
- Use injected clock, hand-derived expectations and real observable boundaries.
- Doubles are allowed for narrow external boundaries, never as MySQL correctness
  evidence. Concurrency tests must overlap independent database connections using
  barriers, not arbitrary sleeps. Prevent test cleanup reaching a non-test database.
- Record commands, exit codes, expected failures and output in reports/tdd/.
  TASKS.md references the evidence and actual commits. No secrets in reports.
- Coverage must include important branches and rejection invariants, not tautological
  getters/constants tests. Report uncovered rules instead of chasing a percentage.

## Proposed commands (become executable during M1)
- npm test: available database-independent suite (pending DB checks reported separately).
- npm run test:db: explicit real database preflight/integration command; missing
  configuration is PENDING with nonzero status, never a silent green skip.
- npm run typecheck; npm run lint; npm run build.
- npm run audit:commits: full reachable history including root; CI checkout full depth.
- npm run check: all locally available automated checks, with scope printed honestly.

## CI and reporting
CI validates all commit messages, then runs current tests/checks. RED revisions
remain visible and may fail behavioral tests; do not globally suppress failures.
Database CI requires native MySQL setup plus dedicated environment configuration;
until configured it is an explicit pending job/check, not a passing integration run.
At M7 deliver real suite/coverage results, clean setup instructions, screenshots,
full requirement audit and public repo or verified Git bundle.
