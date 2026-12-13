import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { expect, test } from 'vitest';

test('production startup exits before listening when database initialization fails', async () => {
  const unavailable = createServer(socket => socket.destroy());
  unavailable.listen(0, '127.0.0.1');
  await once(unavailable, 'listening');
  const child = spawn(process.execPath, ['dist/server.js'], {
    env: { ...process.env, NODE_ENV: 'production', PORT: '0', APP_ORIGIN: 'https://example.test',
      JWT_SECRET: randomBytes(48).toString('hex'), JWT_ISSUER: 'fixture', JWT_AUDIENCE: 'fixture',
      DB_HOST: '127.0.0.1', DB_PORT: String(unavailable.address().port), DB_NAME: 'deployment_fixture',
      DB_USER: 'fixture', DB_PASSWORD: 'fixture' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let timer;
  try {
    const outcome = await Promise.race([
      once(child, 'exit').then(([code]) => code),
      new Promise(resolve => child.stdout.on('data', data => {
        if (/listening/i.test(String(data))) resolve('accepted requests');
      })),
      new Promise(resolve => { timer = setTimeout(() => resolve('timeout'), 8000); })
    ]);
    expect(outcome).toBe(1);
  } finally {
    clearTimeout(timer);
    child.kill();
    unavailable.close();
  }
}, 12000);
