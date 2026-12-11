import { afterEach, beforeEach, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const trailer = 'Co-authored-by: Codex <AI@users.noreply.github.com>';
let directory;
function git(...args) {
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key];
  return spawnSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid',
    '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=' + resolve('.githooks'), ...args],
    { cwd: directory, encoding: 'utf8', env });
}
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'incubyte-hook-'));
  expect(git('init', '-q').status).toBe(0);
  mkdirSync(join(directory, 'reports/tdd'), { recursive: true });
  writeFileSync(join(directory, 'reports/tdd/event.txt'), 'Command: npm test\nExit: 1\nExpected failure\n');
  expect(git('add', 'reports/tdd/event.txt').status).toBe(0);
});
afterEach(() => rmSync(directory, { recursive: true, force: true }));

it.each([
  ['missing attribution', 'docs: explain local setup', false],
  ['wrong spacing', 'docs: explain local setup\n\n' + trailer, false],
  ['wrong attribution address', 'docs: explain local setup\n\n\n' + trailer.replace('AI@', 'wrong@'), false],
  ['empty subject description', 'docs: \n\n\n' + trailer, false],
  ['missing TDD metadata', 'feat: validate an event\n\n\n' + trailer, false],
  ['documentation commit', 'docs: explain local setup\n\n\n' + trailer, true],
  ['RED commit', 'test: reject duplicate event\n\nTask: M4.1\nPhase: RED\nEvidence: reports/tdd/event.txt\n\n\n' + trailer, true],
])('%s', (_, message, valid) => {
  const result = git('commit', '--allow-empty', '--cleanup=verbatim', '-m', message);
  expect(result.status === 0, result.stderr).toBe(valid);
});

it('rejects GREEN without a preceding RED in the same task', () => {
  const msg = 'feat: accept booking\n\nTask: M4.1\nPhase: GREEN\nEvidence: reports/tdd/event.txt\n\n\n' + trailer;
  const result = git('commit', '--allow-empty', '--cleanup=verbatim', '-m', msg);
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('preceding RED');
});

it('rejects evidence missing from the proposed commit', () => {
  const msg = 'test: reject duplicate event\n\nTask: M4.1\nPhase: RED\nEvidence: reports/tdd/absent.txt\n\n\n' + trailer;
  const result = git('commit', '--allow-empty', '--cleanup=verbatim', '-m', msg);
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('Missing evidence');
});

it('rejects a GREEN commit backed only by a failing test report', () => {
  const message = phase => (phase === 'RED' ? 'test' : 'feat') + ': check event price\n\nTask: M4.1\nPhase: ' +
    phase + '\nEvidence: reports/tdd/event.txt\n\n\n' + trailer;
  expect(git('commit', '--cleanup=verbatim', '-m', message('RED')).status).toBe(0);
  const result = git('commit', '--allow-empty', '--cleanup=verbatim', '-m', message('GREEN'));
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('exit status');
});
