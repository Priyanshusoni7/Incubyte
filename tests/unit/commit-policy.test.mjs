import { afterEach, beforeEach, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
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
