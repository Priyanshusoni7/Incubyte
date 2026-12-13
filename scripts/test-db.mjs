import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

if (existsSync('.env')) process.loadEnvFile('.env');
const settings = process.env;
const keys = ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'DB_TEST_NAME'];
const missing = keys.filter(key => !settings[key]);
if (settings.NODE_ENV === 'production') {
  console.error('Database tests require a non-production environment.');
  process.exitCode = 1;
} else if (missing.length) {
  console.error('PENDING: missing ' + missing.join(', '));
  process.exitCode = 2;
} else if (!/^\d+$/.test(settings.DB_PORT) || +settings.DB_PORT < 1 || +settings.DB_PORT > 65535) {
  console.error('Invalid database port.');
  process.exitCode = 1;
} else if (settings.DB_TEST_NAME !== 'incubyte1_test' || settings.DB_NAME.toLowerCase() === settings.DB_TEST_NAME) {
  console.error('Unsafe test schema.');
  process.exitCode = 1;
} else {
  const require = createRequire(import.meta.url);
  const bin = join(dirname(require.resolve('vitest/package.json')), 'vitest.mjs');
  const result = spawnSync(process.execPath, [bin, 'run', 'tests/db'], { stdio: 'inherit' });
  process.exitCode = result.status ?? 1;
}
