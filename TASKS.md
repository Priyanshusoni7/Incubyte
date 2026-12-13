# Tasks and milestone gates

## Current authorization/status
- M0 documents and assessment-audit skill: created and pushed in 25ecf35.
- M0/M1 complete. M2-M7 authorized, including frontend design and implementation.
- Batch related feature tests and implementation in RED/GREEN pairs; target 12-15
  additional commits after e1522cc. Submission deadline: 13 December, 6 PM IST.
- Complete AI histories: USER-MANAGED; not a development blocker. Submission audit
  must still record actual delivery, never assume complete exports exist.
- Local MySQL settings supplied. TCP handshake verified MySQL 8.0.40. Authenticated access verified for the application and dedicated test schemas. The test-schema temporary-table read/write and rollback probe passed.

## M0 — planning and compliance
- [x] M0.1 Create AGENTS.md, REQUIREMENTS.md, ARCHITECTURE.md, TEST_PLAN.md, TASKS.md.
- [x] M0.2 Create repository-local lightweight assessment-audit skill and README.
- [x] Cross-check all R01-R19/P01-P10 mappings against original four-page PDF.
- [x] Commit and push documents with PDF coauthor format; report M0.

## M1 — foundation (each behavior gets its own real RED/GREEN commits)
- [x] M1.1 Minimal Node/TypeScript/Vitest tooling and ignore/environment templates.
      Pure scaffolding/configuration is labeled honestly; no frontend application.
- [x] M1.2 Commit-message policy: execute malformed and valid message tests;
      RED evidence -> commit -> minimal validator -> full suite -> GREEN -> push.
- [x] M1.3 History sequencing: reject GREEN without prior matching RED; preserve
      root/history and validate evidence references; RED/GREEN/push.
- [x] M1.4 Environment boundary: blank/partial MySQL inputs explicitly pending,
      invalid ports rejected, complete inputs parsed without printing secrets;
      RED/GREEN/push.
- [x] M1.5 Minimal HTTP liveness/error boundary with no DB readiness claim;
      RED/GREEN/push. Typecheck/lint/build.
- [x] M1.6 Native MySQL verification entry point and migration location; missing
      configuration explicitly PENDING; no MySQL correctness claims from mocks.
- [x] M1.7 Local hook setup and CI reuse lightweight validators/check commands.
- [x] M1.8 Foundation verification and audit report pushed in 96f32aa.

### M1 database-dependent verification
- [x] MySQL connection/version and isolated test database safety check.
- [x] Real migration ledger/schema execution and data persistence across runner restarts.
- [x] Foundation-level transaction rollback and separate-connection locking probe (see M1.8).
Schema/transaction behavior cannot receive a verified GREEN until actual MySQL
tests run. Do not bypass genuine TDD to implement untested database functionality.

## Remaining milestones - authorized
- M2 Frontend design: auth, discovery/filter, booking, My Bookings, admin; desktop,
  mobile, navigation, accessibility and loading/error states.
- M3 Auth: registration -> login -> token/roles -> refresh restore/logout -> forms.
- M4 Events: create -> uniqueness -> list -> each filter -> edit/delete -> add seats
  -> corresponding UI.
- M5 Booking: quantity/time -> persistence/pricing -> inventory/rollback -> races
  -> booking UI.
- M6 Own bookings -> cancellation ownership/time/status -> restoration/races -> UI.
- M7 Browser journeys, quality review, setup rehearsal, screenshots/reports,
  complete transcript/user handoff, requirement audit and submission approval.

## Evidence ledger
Append per increment: task, RED/GREEN/REFACTOR or DOCS/SETUP, command + observed
result, report path, commit reference (record in a subsequent commit, never amend).
Record important decisions and limitations with the task. Use actual outputs only.

### 2026-12-11 — M0 documentation and execution blocker
- Created approved planning documents, README and repository-local audit skill.
- Added .env.example with blank credential placeholders and ignored local secret
  environment files. No credentials supplied; no application functionality exists.
- Node 24.15.0/npm 11.12.1 available. No MySQL-dependent tests executed.
- Read-only documentation inventory verified all 29 requirement IDs and all nine
  expected documents/templates. This is a documentation check, not application
  test evidence.
- Initial repository inspection: branch main, no commits, empty remote heads.
- Default Git HTTPS failed with Windows schannel SEC_E_NO_CREDENTIALS.
  `git -c http.sslBackend=openssl ls-remote --heads origin` exited 0; remote access
  works without disabling certificate verification. Push has NOT been attempted.
- Git branch/stage/commit failed: .git/HEAD.lock and .git/index.lock Permission
  denied. Reinspection confirms branch is still main, all documents untracked,
  and no commit was created. The environment grants .git read access only.
- BLOCKED: M0 commit/push and dependent M1 test-first implementation. Do not invent
  SHAs or proceed with functionality before the required RED commits can be made.
- Resume after Git metadata write access is available: reread instructions/status,
  commit M0 with the prepared coauthor format, push, then execute M1 as authorized.

### 2026-12-12 — M0 readiness update
- Approved shell execution reads the repository; ordinary shell provisioning still fails.
- npm registry ping succeeded using Node 24.15.0 and npm 11.12.1. Local MySQL service
  is running and answered the protocol handshake. No password or schema was verified.
- .env is ignored and untracked; only .env.example was present at inspection.
- Use automated Git where allowed. If an operation is restricted, follow AGENTS.md's
  human-assisted PowerShell handoff and independently verify the resulting history.

- M1.1 SETUP: dependencies installed. npm run typecheck, lint and build each exited 0.
- M1.2 RED — require attribution on commits created through Git. See reports/tdd/M1.2-red.txt.
- M1.2 GREEN — validate commit messages and PDF coauthor formatting. See reports/tdd/M1.2-green.txt.
- M1.3 RED — reject orphan GREEN commits and absent evidence. See reports/tdd/M1.3-red.txt.
- M1.3 GREEN — check task history and evidence in Git objects. See reports/tdd/M1.3-green.txt.
- M1.4 RED — require explicit pending and unsafe database configuration outcomes. See reports/tdd/M1.4-red.txt.
- M1.4 GREEN — validate database settings before running MySQL checks. See reports/tdd/M1.4-green.txt.
- M1.5 RED — specify HTTP liveness and JSON missing-route responses. See reports/tdd/M1.5-red.txt.
- M1.5 GREEN — serve process health and structured route errors. See reports/tdd/M1.5-green.txt.
- M1.3b RED — catch a GREEN commit reusing failing test evidence. See reports/tdd/M1.3b-red.txt.
- M1.3b GREEN — require phase-appropriate exit status in saved evidence. See reports/tdd/M1.3b-green.txt.

- M1 readiness: automated stage, commit and push verified through 19cefab. Use the human-assisted fallback only for restricted operations. The real DB connection suite passed (1/1).
- M1.6: RED 2404387 and GREEN 2790e05 pushed. MySQL 2/2 passed. Local PowerShell regression passed all 15 unit tests, typecheck, lint and build.
- M1.7: local hook path verified as .githooks. CI configuration prepared; first hosted run pending.

### 2026-12-12 - M1.8 foundation review at b7f166b

- Verified GitHub main at b7f166b. [Foundation checks run 49006110044](https://github.com/Priyanshusoni7/Incubyte/actions/runs/49006110044) completed successfully. The workflow checks full history and runs the database-independent suite. Hosted MySQL is pending.
- Local verification: commit audit passed all 15 commits. Typecheck, lint and standalone build exited 0. In this managed shell, 5 of 15 unit tests passed and 10 stopped at temporary repository setup (`git init` returned 1). The earlier user-terminal run passed all 15, and CI passed on this revision.
- Local `npm run test:db` passed both tests: connection to the dedicated schema and repeated migration execution preserving data. A separate two-connection InnoDB probe verified the selected schema on both connections, changed a row inside an open transaction, observed MySQL error 3572 on the competing NOWAIT lock, then rolled back. The second connection acquired the lock and read the original quantity. The probe removed its uniquely named table.
- R01-R02: Express liveness, JSON 404, backend build and MySQL foundation verified. R03-R19: feature APIs, business transactions and SPA planned for M2-M7. The lock probe covers MySQL behavior only. Failure/recovery and checksum rejection in the migration runner still lack dedicated integration tests.
- P01-P04/P08: reviewed foundation source, hook and workflow, six chronological RED/GREEN pairs and saved phase evidence. Root 25ecf35 follows the assessment receipt documented in REQUIREMENTS.md. Local hook points to the tracked executable. Coverage percentage was not measured.
- P05-P07/P09-P10: README and AI reflection started; final walkthrough, setup rehearsal, screenshots, final test report and submission audit remain open. Conversation preservation is user-managed. Deployment is optional.
- M1.8 verification and review performed. The remaining gate item is committing this report and verifying its push. Stop before M2 for approval.

- M1 attribution follow-up, RED: the two new-message tests failed as expected. The current policy rejects codex@openai.com and accepts the previous address. See reports/tdd/M1-attribution-red.txt. The existing hook also enforces the previous address on the RED commit itself.
- M1 attribution GREEN: new Codex commits require codex@openai.com; historical validation uses the ancestry of the last legacy commit. RED 384cec7. See reports/tdd/M1-attribution-green.txt.
- M3 auth RED: four HTTP integration tests reached the app with the dedicated MySQL schema verified. All four failed on missing routes (404). See reports/tdd/M3-auth-red.txt.
- M3 auth GREEN: registration, login, session lookup, CSRF checks and logout revocation passed against MySQL. Full database suite passed 6/6 before adding M4 tests. Typecheck, lint and build passed. Managed-shell unit run: 7 passed; 10 Git hook fixtures stopped at git init. See reports/tdd/M3-auth-green.txt.
- M4 events RED: anonymous discovery and ordinary-user writes returned 404 instead of 401 and 403. See reports/tdd/M4-events-red.txt.
- M4 events GREEN: protected discovery and five combined filters, admin create/edit/delete/add-seats, unique codes and soft deletion passed integration checks. MySQL suite 8/8 before booking RED; typecheck, lint and build passed. Managed-shell unit run: 7 passed, 10 blocked at fixture git init. Confirmed-booking start-time guard follows with the bookings schema. See reports/tdd/M4-events-green.txt.
- M5/M6 booking and cancellation RED: three MySQL-backed scenarios failed at the missing booking endpoint. See reports/tdd/M5-bookings-red.txt.
- M5/M6 booking GREEN: real MySQL suite passed, including exact historical totals, final-seat contention, ownership and concurrent cancellation. Typecheck, lint and build passed. See reports/tdd/M5-bookings-green.txt.
- UI RED: the public entry page returns 404. See reports/tdd/UI-red.txt.
- UI GREEN: React SPA serves registration, login, discovery, booking, cancellation and event administration. Public HTML and linked JavaScript bundle test passed. Browser journeys and screenshots pending.
- M7: verified frontend push 5557bb3, hosted checks, 11 MySQL tests, 26-commit audit and Chrome booking/admin flow. See reports/verification.md and README screenshots. Conversation exports and submission are user-managed.
- Frontend redesign RED: booking and cancellation both issued a mutation without presenting a confirmation dialog. Two focused DOM tests failed on the missing dialog; see reports/tdd/UI-redesign-red.txt.
- UI-redesign GREEN: responsive auth, discovery, bookings and admin screens; review dialogs and accessible error feedback. Focused checks passed. See reports/tdd/UI-redesign-green.txt.
- Marketplace RED: event details, private wishlist and admin analytics endpoints return 404. See reports/tdd/marketplace-red.txt.
- Marketplace GREEN: authenticated event details, user-specific saved events, admin-only analytics and five sample events. Three targeted MySQL tests passed; see reports/tdd/marketplace-green.txt.
- Product UI RED: event details and post-booking confirmation are missing. See reports/tdd/product-ui-red.txt.
- Product UI GREEN: event details, private wishlist, discovery, booking confirmation, QR/print pass and admin analytics integrated. See reports/tdd/product-ui-green.txt. Screenshot refresh follows personal visual review.
- Waitlist and customer experience RED: two real inventory tests and one navigation test failed at the missing waitlist routes and destination. See reports/tdd/waitlist-red.txt.
- Waitlist GREEN: transactional queue priority, membership and in-app opportunities; responsive customer and admin refinement. See reports/tdd/waitlist-green.txt. Screenshots await visual approval.
