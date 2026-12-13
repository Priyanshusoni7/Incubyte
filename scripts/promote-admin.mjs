import { database } from '../dist/database.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: node scripts/promote-admin.mjs registered-email');
  process.exitCode = 1;
} else {
  const pool = database();
  try {
    const [result] = await pool.execute("UPDATE users SET role = 'ADMIN' WHERE email = ?", [email]);
    if (!result.affectedRows) throw Error('Registered account not found.');
    console.info('Administrator role confirmed.');
  } catch (error) {
    console.error(error.code ?? error.message);
    process.exitCode = 1;
  } finally { await pool.end(); }
}
