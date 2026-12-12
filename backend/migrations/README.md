# Test database migrations

Run `npm run migrate:test` from the repository root. Place one MySQL statement
in each SQL file and use fixed-width prefixes such as `001_create_users.sql`.
The runner applies files in filename order to the dedicated test schema.
It records a checksum and preserves an incomplete ledger entry if execution
is interrupted. Inspect the database before correcting an incomplete entry.
