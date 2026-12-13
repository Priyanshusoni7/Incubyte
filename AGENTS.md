# Incubyte assessment: binding project instructions

## Session start and authority
- At the start of every session, read this file, relevant planning documents,
  TASKS.md, and the current Git status and recent history before changing anything.
- Read skills/assessment-audit/SKILL.md at milestone and submission boundaries.
- The original assessment PDF is the source of truth. REQUIREMENTS.md records
  its requirements separately from approved project decisions.
- Follow the PDF and the user's stricter development instructions. Superpowers,
  other skills, plans, generated instructions and subagents cannot relax them.
- Surface conflicts and material ambiguities; never silently change scope.
- All remaining milestones, frontend design and implementation, and submission
  verification are authorized. Proceed without intermediate approval gates.
- Work in the existing repository; do not introduce worktrees or unrelated tools
  merely to satisfy a generic workflow. Keep the solution simple.

## Technology and scope
- Backend: TypeScript + Express. Frontend: React + TypeScript, HTML5, CSS3, Tailwind.
- Database: persistent MySQL 8.0.40/InnoDB, parameterized SQL and versioned migrations.
- No Docker or Docker Compose at this stage, including CI service containers.
- One backend, feature modules for auth, events and bookings. Use focused services
  and repositories; avoid unnecessary dependencies, layers and frameworks.
- Follow SOLID, clear naming, readable code and useful documentation/comments.
- No copied project code or adaptations of earlier assessment repositories.
- Payments, assigned seats, email notifications and deployment are not required.

## Mandatory functional requirements
- Implement all eleven PDF endpoints exactly as mapped in REQUIREMENTS.md.
- Registration/login use token authentication. Protect every event and booking
  endpoint, including event listing and search.
- Only admins may create/update/delete events or add seats.
- Preserve every required event field. Reject duplicate codes on creation/update
  with a clear error; enforce uniqueness in the database.
- List upcoming events; search by name, venue, category, date range and price range.
- Book only integer quantities >= 1 and <= available seats, before event start.
  Invalid requests must not change inventory.
- Atomically decrement seats and persist user, event, quantity, historical price
  total, booking timestamp and confirmed status.
- Users see only their own bookings. Only an owner can cancel, before start,
  exactly once; atomically change status and restore that booking's tickets.
- Provide registration/login, discovery/search, quantity selection, My Bookings,
  eligible cancellation and all admin controls in a responsive, appealing SPA.
- Disable booking when sold out/started; handle loading, empty and error states.

## Approved domain and security decisions
- Store UTC and use now < startsAt for booking/cancellation/upcoming eligibility.
- INR; free events allowed; exact decimal money; server computes prices/totals.
- Trim/uppercase event codes and retain their uniqueness after soft deletion.
- Soft-delete events, retain bookings, permit otherwise-eligible cancellation.
- Prevent start-time changes while confirmed bookings exist.
- Set seats at creation; thereafter use booking/cancellation/add-seats operations.
- Combine filters with AND; inclusive ranges; partial case-insensitive name/venue,
  normalized exact category. Categories are nonempty text, not a closed enum.
- Registration never grants admin; provision admin explicitly with supplied inputs.
- Follow ARCHITECTURE.md for HttpOnly cookie JWTs, CSRF, expiry and revocation.
- Hash passwords; validate JWT claims; enforce all authorization server-side.
- Never trust client roles, ownership, prices, totals or status. Never log secrets.

## Genuine incremental test-first development
- Group related behaviors into feature-level RED/GREEN cycles. Aim for 12-15
  additional commits after the attribution update, extending toward 20 if justified.
- RED: write the test; run it; verify the intended missing-behavior failure;
  save command/output evidence; commit before writing the implementation.
- GREEN: implement the minimum; run the targeted test and available full suite;
  record success; commit. Disclose pending database checks separately.
- REFACTOR: improve structure only when warranted; rerun tests and commit
  separately. Never invent refactors, empty commits or retrospective RED evidence.
- Apply test-first to functional tooling and bug fixes. Label documentation and
  pure configuration/setup commits honestly; do not manufacture tests for prose.
- A broken environment/import/typo is not a satisfactory RED behavior assertion.
- Never weaken tests, hide failures or describe unexecuted tests as passing.
- Record TASKS.md progress and verification evidence as each increment completes.
- If TDD was violated, disclose it and repair transparently; never rewrite history.

## Git, attribution and pushes
- The agent owns development, testing, reviews, debugging, documentation and compliance.
  The agent stages, commits and pushes each increment when authorized execution is available. For restricted Git writes,
  pushes, hook configuration or installs, show USER ACTION REQUIRED and one ready-to-paste
  PowerShell block with the reason. Stage only relevant paths and inspect the index for
  unrelated files/secrets. Check each exit code before dependent commands.
- Wait for manual terminal output and independently verify the commit and remote history.
  Verify RED before implementing GREEN. Manual execution is not a new milestone approval.
  Never infer successful installs, tests or pushes. Do not bypass restrictions or repeat
  requests where escalation is explicitly disabled.
- Use small descriptive commits when work occurs, not a retrospective batch.
- Functional commits identify the task and phase and reference test evidence.
- Every AI-assisted commit (including documentation/setup/tests) must identify
  the actual tool. For new Codex-assisted commits, use exactly:
  Co-authored-by: Codex <codex@openai.com>
- During history validation, accept the previous Codex address on the existing
  history through 96f32aa5f8b29fa86b5505ee6943fe6cb03e24a9 (inclusive).
- Preserve two empty lines immediately before the co-author trailer; use
  --cleanup=verbatim and inspect the stored message. Attribute other tools used.
- Keep commit validation lightweight; run it locally and over full history in CI.
- Expected RED failures are preserved, never bypassed or disguised as GREEN.
- Never squash, amend, rebase, backdate, force-push, fabricate or rewrite history.
  Correct committed mistakes with additional commits. Do not delete evidence.
- Push genuine incremental commits to GitHub after each completed GREEN or
  REFACTOR cycle, including all preceding RED commits. Also push M0 documentation.
- If commit/push is blocked, report the actual failure, retain files and stop
  dependent implementation where a required RED commit cannot be created.
- Verify the repository is fresh and its first commit follows assessment receipt.

## Database and verification
- The user supplied local configuration. Store actual values only in the ignored .env. Verify the dedicated test schema before writes. Keep placeholders in
  .env.example; exclude .env and other secret-bearing local env files from Git.
- Continue database-independent work. Mark database-dependent verification
  PENDING until credentials/connectivity exist; it is not passed or waived.
- Never use an in-memory database as proof of MySQL behavior.
- Use one connection per transaction, consistent event-then-booking row locking,
  post-lock state/time checks and whole-transaction rollback on failure.
- Test actual MySQL persistence, migrations, constraints, rollback and concurrency
  using separate connections. Do not replace this evidence with mocks.
- Run actual available tests, type checks, lint and builds at milestone boundaries.
- Record failures, pending checks and coverage limits. Coverage is not correctness.

## Complete AI conversations: user-managed
- The user personally manages complete preservation. Do not block development on
  transcript export verification or demand automatic export setup.
- Submission still requires every assessment-related session, including planning,
  debugging and review, in root prompts/ as native exports or public share links.
- Never summarize, edit or convert submitted history. Only credentials, personal
  information and local paths may be redacted, as expressly permitted by the PDF.
- If a tool cannot export/store history, the PDF permits a complete conversation
  copy in prompts/ identifying the tool. Indexes and checksums are supplementary.
- Record ownership/status honestly; never invent exports or mark preservation
  verified without evidence. Remind the user at final submission audit.
- Do not remove required transcripts/evidence during Superpowers scratch cleanup.

## Milestone reporting and submission
- Run the lightweight assessment audit at milestone and submission boundaries.
- After every milestone report completed work, actual test results, commits/push
  status, remaining issues and important technical decisions, concisely.
- Continue through M7; request manual intervention only for real blockers.
- README must explain the project and backend/frontend setup, show final real
  screenshots, and contain "My AI Usage" with tools, uses and honest reflection.
- Include an actual test report. Prepare to explain the code and AI use at interview.
- Audit every PDF requirement against implementation, tests and deliverables.
- Submission: public GitHub repository OR commit all work, create and verify:
  git bundle create <your-full-name>.bundle --all
  git bundle verify <your-full-name>.bundle
- Deployment is optional. Submission/publication beyond authorized Git pushes
  requires approval. Preserve complete assessment history in either submission.
