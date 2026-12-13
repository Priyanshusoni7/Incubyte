import { app } from './app.js';
import { migrate } from '../scripts/migrations.mjs';

try {
  const { APP_ORIGIN, DB_NAME, DB_TEST_NAME, JWT_SECRET, NODE_ENV } = process.env;
  const production = NODE_ENV === 'production';
  const port = Number(process.env.PORT || 3000);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error('Invalid PORT.');
  if (!DB_NAME || ['incubyte1_test', DB_TEST_NAME?.toLowerCase()].includes(DB_NAME.toLowerCase()))
    throw Error('Configure a separate application database.');
  if (production && (!APP_ORIGIN || new URL(APP_ORIGIN).origin !== APP_ORIGIN || !APP_ORIGIN.startsWith('https://')))
    throw Error('APP_ORIGIN must be the public HTTPS origin without a trailing slash.');
  if (Buffer.byteLength(JWT_SECRET ?? '') < 32) throw Error('JWT_SECRET requires at least 32 bytes.');
  await migrate(DB_NAME, 'backend/migrations', { application: true });
  const host = production ? '0.0.0.0' : '127.0.0.1';
  app.listen(port, host, () => console.log('Listening on ' + host + ':' + port));
} catch (error) {
  const failure = error as Error & { code?: string };
  console.error('Startup failed:', failure.code ?? failure.message);
  process.exitCode = 1;
}
