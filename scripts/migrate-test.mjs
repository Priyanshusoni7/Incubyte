import { migrate } from './migrations.mjs';

try {
  const { DB_TEST_NAME, DB_NAME, NODE_ENV } = process.env;
  if (NODE_ENV === 'production' || !DB_NAME || DB_TEST_NAME !== 'incubyte1_test' || DB_NAME.toLowerCase() === DB_TEST_NAME)
    throw Error('Unsafe test schema.');
  await migrate(DB_TEST_NAME, process.argv[2] ?? 'backend/migrations');
} catch (error) {
  console.error('Migration failed:', error.code ?? error.message);
  process.exitCode = 1;
}
