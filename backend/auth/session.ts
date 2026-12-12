import type { CookieOptions, RequestHandler } from 'express';
import { jwtVerify, SignJWT } from 'jose';
import { database } from '../database.js';
import { HttpError } from '../http.js';
import { publicUser, type User } from './users.js';

export const cookieName = 'incubyte_session';
export const lifetime = 1800;
export function cookieOptions(): CookieOptions {
  const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(process.env.APP_ORIGIN ?? '');
  return { httpOnly: true, secure: process.env.NODE_ENV === 'production' || !local, sameSite: 'lax', path: '/' };
}

function settings() {
  const secret = Buffer.from(process.env.JWT_SECRET ?? '');
  if (secret.length < 32) throw Error('JWT signing secret must contain at least 32 bytes.');
  return { secret, issuer: process.env.JWT_ISSUER || 'incubyte-ticket-booking',
    audience: process.env.JWT_AUDIENCE || 'incubyte-ticket-booking-web' };
}

export async function issueToken(user: User) {
  const { secret, issuer, audience } = settings();
  return new SignJWT({ ver: user.auth_version }).setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(user.id).setIssuer(issuer).setAudience(audience).setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + lifetime).sign(secret);
}

export const requireUser: RequestHandler = async (req, res, next) => {
  const unauthorized = new HttpError(401, 'UNAUTHENTICATED', 'Please sign in.');
  const cookie = req.headers.cookie?.split(';').map(value => value.trim())
    .find(value => value.startsWith(cookieName + '='));
  if (!cookie) throw unauthorized;
  const { secret, issuer, audience } = settings();
  let claims;
  try {
    ({ payload: claims } = await jwtVerify(cookie.slice(cookieName.length + 1), secret, {
      issuer, audience, algorithms: ['HS256'], typ: 'JWT', maxTokenAge: lifetime,
      requiredClaims: ['sub', 'exp', 'iat', 'ver']
    }));
  } catch { throw unauthorized; }
  if (typeof claims.sub !== 'string' || !Number.isSafeInteger(claims.ver)) throw unauthorized;
  const [rows] = await database().execute<User[]>('SELECT id,email,role,auth_version FROM users WHERE id = ?', [claims.sub]);
  if (!rows[0] || rows[0].auth_version !== claims.ver) throw unauthorized;
  res.locals.user = publicUser(rows[0]);
  next();
};
