import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function inspectMessage(raw, legacy = false) {
  const text = raw.replaceAll('\r\n', '\n').trimEnd();
  const [subject] = text.split('\n');
  if (!/^(docs|chore|build|ci|test|feat|fix|refactor)(?:\([\w-]+\))?: \S.+/.test(subject))
    throw Error('Use a descriptive commit subject.');
  const trailers = /[^\n]\n\n\n(Co-authored-by: [^\n]+(?:\nCo-authored-by: [^\n]+)*)$/.exec(text)?.[1];
  if (!trailers)
    throw Error('Include the AI coauthor trailer after exactly two empty lines.');
  const codex = 'Co-authored-by: Codex <codex@openai.com>';
  const lines = trailers.split('\n');
  if (!legacy && !lines.includes(codex))
    throw Error('Include the Codex coauthor trailer with codex@openai.com.');
  for (const line of lines) {
    if (!legacy && line === codex) continue;
    const tool = /^Co-authored-by: ([^<>\n]+) <AI@users\.noreply\.github\.com>$/.exec(line)?.[1];
    if (!tool || (!legacy && tool.trim().toLowerCase() === 'codex'))
      throw Error('Invalid AI coauthor trailer.');
  }
  if (/^(docs|chore|ci|build)\b/.test(subject)) return null;
  const task = /^Task: ([\w.-]+)$/m.exec(text)?.[1];
  const phase = /^Phase: (RED|GREEN|REFACTOR)$/m.exec(text)?.[1];
  const evidence = /^Evidence: (reports\/tdd\/[\w.-]+\.txt)$/m.exec(text)?.[1];
  const expected = subject.startsWith('test') ? 'RED' : subject.startsWith('refactor') ? 'REFACTOR' : 'GREEN';
  if (!task || phase !== expected || !evidence) throw Error('Missing or inconsistent Task, Phase or Evidence.');
  return { task, phase, evidence };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { inspectMessage(readFileSync(process.argv[2], 'utf8')); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
