import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';

const prefix = '$argon2id$v=19$m=19456,t=2,p=1';
function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => argon2('argon2id', {
    message: password, nonce: salt, parallelism: 1, memory: 19456, passes: 2, tagLength: 32
  }, (error, hash) => error ? reject(error) : resolve(hash)));
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await derive(password, salt);
  return [prefix, salt.toString('base64').replace(/=+$/, ''), hash.toString('base64').replace(/=+$/, '')].join('$');
}

export async function matchesPassword(password: string, encoded?: string) {
  const parts = encoded?.split('$');
  const valid = parts?.length === 6 && parts.slice(0, 4).join('$') === prefix;
  const salt = valid ? Buffer.from(parts[4], 'base64') : null;
  const expected = valid ? Buffer.from(parts[5], 'base64') : null;
  // Unknown users still incur a password derivation.
  const actual = await derive(password, salt?.length === 16 ? salt : Buffer.alloc(16));
  return expected?.length === actual.length && salt?.length === 16 && timingSafeEqual(actual, expected);
}
