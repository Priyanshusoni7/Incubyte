import mysql from 'mysql2/promise';
import { expect, it } from 'vitest';

it.skipIf(!process.env.DB_HOST)('connects to the dedicated test schema', async () => {
  const { DB_TEST_NAME: database, DB_NAME: appName } = process.env;
  if (database !== 'incubyte1_test' || database === appName) throw Error('Unsafe test schema.');
  const db = await mysql.createConnection({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT),
    user: process.env.DB_USER, password: process.env.DB_PASSWORD, database, connectTimeout: 5000 });
  try {
    const [[row]] = await db.query('SELECT DATABASE() AS name, VERSION() AS version');
    expect(row.name).toBe(database);
    expect(row.version).toMatch(/^8\./);
  } finally { await db.end(); }
});
