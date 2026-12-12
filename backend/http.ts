import type { ErrorRequestHandler, RequestHandler } from 'express';

export class HttpError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) { super(message); }
}

export const protectMutations: RequestHandler = (req, _res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (!process.env.APP_ORIGIN || req.get('Origin') !== process.env.APP_ORIGIN ||
      req.get('X-CSRF-Protection') !== '1') {
    throw new HttpError(403, 'FORBIDDEN', 'Request origin or CSRF header is invalid.');
  }
  if (!req.is('application/json')) throw new HttpError(415, 'JSON_REQUIRED', 'Send a JSON request.');
  next();
};

export const handleError: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);
  const error = err instanceof HttpError ? err :
    err.type === 'entity.parse.failed' ? new HttpError(400, 'INVALID_JSON', 'Invalid JSON.') :
    err.type === 'entity.too.large' ? new HttpError(413, 'BODY_TOO_LARGE', 'Request body is too large.') :
    new HttpError(500, 'INTERNAL_ERROR', 'The request could not be completed.');
  res.status(error.status).json({ error: { code: error.code, message: error.message } });
};
