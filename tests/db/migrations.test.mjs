import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import mysql from 'mysql2/promise';
import { expect, it } from 'vitest';

it('applies a numbered migration once and preserves its data on the next run', async () => {
  const { DB_TEST_NAME: database, DB_NAME: application } = process.env;
  if (database !== 'incubyte1_test' || database === application) throw Error('Unsafe test schema.');
  const db = await mysql.createConnection({ database, host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT), user: process.env.DB_USER, password: process.env.DB_PASSWORD });
  const table = 'probe_' + randomUUID().replaceAll('-', '');
  const filename = '001_' + table + '.sql';
  const dir = await mkdtemp(join(tmpdir(), 'incubyte-migration-'));
  const migrate = () => spawnSync(process.execPath,
    [process.env.npm_execpath, 'run', '--if-present', 'migrate:test', '--', dir],
    { encoding: 'utf8', timeout: 15000 }).status;
  try {
    await writeFile(join(dir, filename), 'CREATE TABLE ' + table + ' (id INT PRIMARY KEY) ENGINE=InnoDB');
    expect(migrate()).toBe(0);
    const [tables] = await db.execute(
      'SELECT table_name FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ?', [table]);
    expect(tables, 'migration must create its table in the dedicated schema').toHaveLength(1);
    await db.query('INSERT INTO ' + table + ' VALUES (17)');
    expect(migrate()).toBe(0);
    const [rows] = await db.query('SELECT id FROM ' + table);
    expect(rows).toEqual([{ id: 17 }]);
  } finally {
    try {
      await db.query('DROP TABLE IF EXISTS ' + table);
      const [ledger] = await db.query("SHOW TABLES LIKE 'schema\\_migrations'");
      if (ledger.length) await db.execute('DELETE FROM schema_migrations WHERE filename = ?', [filename]);
    } finally {
      await db.end();
      await rm(dir, { recursive: true, force: true });
    }
  }
}, 40000);
