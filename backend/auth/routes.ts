import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { database } from '../database.js';
import { HttpError } from '../http.js';
import { matchesPassword } from './password.js';
import { cookieName, cookieOptions, issueToken, lifetime, requireUser } from './session.js';
import { publicUser, registerUser, userByEmail } from './users.js';

function credentials(body: Record<string, unknown> | null, registering = false) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body?.password;
  if (!body || Object.keys(body).some(key => key !== 'email' && key !== 'password') ||
      email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== 'string' || password.length < (registering ? 8 : 1) || password.length > 256)
    throw new HttpError(400, 'INVALID_CREDENTIAL_FIELDS', 'Enter a valid email and password.');
  return { email, password };
}

export const auth = Router();
auth.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
const limitAttempts = rateLimit({ windowMs: 15 * 60_000, limit: 40, standardHeaders: 'draft-8',
  legacyHeaders: false, message: { error: { code: 'RATE_LIMITED', message: 'Try again later.' } } });

auth.post('/register', limitAttempts, async (req, res) => {
  const { email, password } = credentials(req.body, true);
  res.status(201).json(await registerUser(email, password));
});
auth.post('/login', limitAttempts, async (req, res) => {
  const { email, password } = credentials(req.body);
  const user = await userByEmail(email);
  const valid = await matchesPassword(password, user?.password_hash);
  if (!valid || !user) throw new HttpError(401, 'LOGIN_FAILED', 'Invalid email or password.');
  res.cookie(cookieName, await issueToken(user), { ...cookieOptions(), maxAge: lifetime * 1000 }).json(publicUser(user));
});
auth.get('/me', requireUser, (_req, res) => { res.json(res.locals.user); });
auth.post('/logout', requireUser, async (_req, res) => {
  await database().execute('UPDATE users SET auth_version = auth_version + 1 WHERE id = ?', [res.locals.user.id]);
  res.clearCookie(cookieName, cookieOptions()).sendStatus(204);
});
