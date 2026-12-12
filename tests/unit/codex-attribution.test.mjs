import { expect, it } from 'vitest';
import { inspectMessage } from '../../scripts/commit-message.mjs';

const message = email => 'docs: record foundation review\n\n\nCo-authored-by: Codex <' + email + '>';

it('accepts the Codex profile email for a new commit', () => {
  expect(() => inspectMessage(message('codex@openai.com'))).not.toThrow();
});

it('rejects the legacy Codex email for a new commit', () => {
  expect(() => inspectMessage(message('AI@users.noreply.github.com'))).toThrow();
});
