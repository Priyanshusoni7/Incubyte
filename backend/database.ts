import mysql, { type Pool, type PoolConnection } from 'mysql2/promise';

let pool: Pool | undefined;
export function database(): Pool {
  if (pool) return pool;
  const { DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD } = process.env;
  if (!DB_HOST || !DB_NAME || !DB_USER || !DB_PASSWORD || !Number.isInteger(Number(DB_PORT))
      || Number(DB_PORT) < 1 || Number(DB_PORT) > 65535) throw Error('Incomplete database settings.');
  pool = mysql.createPool({ host: DB_HOST, port: Number(DB_PORT), database: DB_NAME,
    user: DB_USER, password: DB_PASSWORD, timezone: 'Z', connectionLimit: 10 });
  pool.on('connection', connection => connection.query("SET time_zone = '+00:00'"));
  return pool;
}

export async function transaction<T>(work: (connection: PoolConnection) => Promise<T>): Promise<T> {
  const connection = await database().getConnection();
  try {
    await connection.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try { await connection.rollback(); } catch { connection.destroy(); }
    throw error;
  } finally { connection.release(); }
}
