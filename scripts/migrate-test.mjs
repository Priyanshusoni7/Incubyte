import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import mysql from 'mysql2/promise';

// MySQL DDL commits implicitly. Reserve each filename before executing its SQL
// so an interrupted run requires inspection before the statement can run again.
async function applyFile(db, directory, filename) {
  const sql = await readFile(join(directory, filename), 'utf8');
  const checksum = createHash('sha256').update(sql).digest('hex');
  const [rows] = await db.execute(
    'SELECT checksum, applied FROM schema_migrations WHERE filename = ?', [filename]);
  if (rows.length) {
    if (rows[0].checksum !== checksum || !rows[0].applied)
      throw Error('Migration needs inspection: ' + filename);
    return;
  }
  await db.execute('INSERT INTO schema_migrations (filename, checksum) VALUES (?, ?)', [filename, checksum]);
  await db.query(sql);
  await db.execute('UPDATE schema_migrations SET applied = TRUE WHERE filename = ?', [filename]);
}

async function migrate(directory) {
  const { DB_TEST_NAME: database, DB_NAME: application, DB_HOST: host,
    DB_USER: user, DB_PASSWORD: password, DB_PORT } = process.env;
  if (!application || database !== 'incubyte1_test' || application === database)
    throw Error('Unsafe test schema.');
  if (!host || !user || !password || !/^\d+$/.test(DB_PORT) || +DB_PORT < 1 || +DB_PORT > 65535)
    throw Error('Incomplete or invalid database configuration.');
  const files = (await readdir(directory)).filter(name => /^\d+_[\w-]+\.sql$/.test(name)).sort();
  const db = await mysql.createConnection({ host, port: Number(DB_PORT), user, password, database });
  try {
    const [[lock]] = await db.query("SELECT GET_LOCK('incubyte1_test.migrations', 5) AS acquired");
    if (lock.acquired !== 1) throw Error('Timed out waiting for the migration lock.');
    await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      filename VARCHAR(255) PRIMARY KEY, checksum CHAR(64) NOT NULL,
      applied BOOLEAN NOT NULL DEFAULT FALSE
    ) ENGINE=InnoDB`);
    for (const file of files) await applyFile(db, directory, file);
  } finally {
    await db.end(); // Closing this connection also releases its named lock.
  }
}

try { await migrate(process.argv[2] ?? 'backend/migrations'); }
catch (error) {
  console.error('Migration failed:', error.code ?? error.message);
  process.exitCode = 1;
}
