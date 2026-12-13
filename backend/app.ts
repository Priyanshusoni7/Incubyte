import {waitlist} from './waitlist.js';
import express from 'express';
import { resolve } from 'node:path';
import { auth } from './auth/routes.js';
import { events } from './events/routes.js';
import { bookings } from './bookings.js';
import { handleError, protectMutations } from './http.js';

import { marketplace } from './marketplace.js';

export const app = express();
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use('/api', protectMutations, express.json({ limit: '16kb' }));
app.use('/api/auth', auth);
app.use('/api/events', events);
app.use('/api/waitlist',waitlist);
app.use('/api', bookings, marketplace);
app.use(express.static(resolve('dist/web')));
app.get('/health', (_request, response) => {
  response.json({ status: 'ok' });
});
// Error middleware handles failures forwarded by Express 5 async routes.
app.use(handleError);
app.use((_request, response) => {
  response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found.' } });
});
