import { execPath, env as parent } from 'node:process';
import { spawnSync } from 'node:child_process';
import { it, expect } from 'vitest';

const fields = { DB_HOST: '', DB_USER: '', DB_PASSWORD: '', DB_NAME: '', DB_TEST_NAME: '', DB_PORT: '' };
const complete = { DB_HOST: 'localhost', DB_USER: 'fixture', DB_PASSWORD: 'fixture-only',
  DB_NAME: 'incubyte1', DB_TEST_NAME: 'incubyte1_test', DB_PORT: '3306' };

it.each([
  ['incomplete settings', { ...fields }, 2, 'PENDING'],
  ['invalid port', { ...complete, DB_PORT: '33.5' }, 1, 'port'],
  ['application schema as test target', { ...complete, DB_TEST_NAME: complete.DB_NAME }, 1, 'schema'],
])('handles %s before connecting', (_, settings, status, expected) => {
  const result = spawnSync(execPath, [parent.npm_execpath, 'run', 'test:db', '--silent'],
    { env: { ...parent, ...settings }, encoding: 'utf8', timeout: 20000 });
  const output = result.stdout + result.stderr;
  expect(output).not.toContain('fixture-only');
  expect(output).toContain(expected);
  expect(result.status).toBe(status);
}, 25000);
