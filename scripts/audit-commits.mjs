import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { inspectMessage } from './commit-message.mjs';

function git(...args) {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  if (result.error) throw result.error;
  return result;
}

function audit() {
  const pending = process.argv[2];
  const exists = git('rev-parse', '--verify', '--quiet', 'HEAD').status === 0;
  if (!exists && !pending) throw Error('No history to audit.');
  const log = exists ? git('log', '--reverse', '--topo-order', '--format=%H%x00%B%x00', 'HEAD') : { status: 0, stdout: '' };
  if (log.status !== 0) throw Error('Cannot read commit history.');
  const fields = log.stdout.split('\0');
  const records = [];
  for (let i = 0; i + 1 < fields.length; i += 2)
    records.push({ sha: fields[i].trim(), message: fields[i + 1] });
  if (pending) records.push({ sha: '', message: readFileSync(pending, 'utf8') });

  const tasks = new Map();
  for (const { sha, message } of records) {
    const entry = inspectMessage(message);
    if (!entry) continue;
    const { task, phase, evidence } = entry;
    const previous = (tasks.get(task) ?? []).findLast(row =>
      !sha || git('merge-base', '--is-ancestor', row.sha, sha).status === 0);
    if (phase === 'GREEN' && previous?.phase !== 'RED') throw Error(task + ' needs a preceding RED.');
    if (phase === 'REFACTOR' && !['GREEN', 'REFACTOR'].includes(previous?.phase)) throw Error(task + ' needs a preceding GREEN.');
    const ref = sha + ':' + evidence;
    const report = git('cat-file', 'blob', ref);
    if (report.status !== 0) throw Error('Missing evidence: ' + ref);
    const exit = /^Exit: (\d+)\r?$/m.exec(report.stdout)?.[1];
    if (!exit || (phase === 'RED') !== (Number(exit) !== 0))
      throw Error('Evidence exit status disagrees with ' + phase + ': ' + ref);
    const rows = tasks.get(task) ?? [];
    rows.push({ sha, phase });
    tasks.set(task, rows);
  }
  if (!pending) console.log('Validated ' + records.length + ' commits.');
}
try { audit(); }
catch (error) { console.error(error.message); process.exitCode = 1; }
