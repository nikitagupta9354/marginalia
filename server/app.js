import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import entryRoutes from './routes/entries.js';
import { notFound, errorHandler } from './middleware/error.js';
import { asyncHandler } from './utils/http.js';

const app = express();

app.set('trust proxy', 1); // Vercel sits behind a proxy; needed for rate limiting + secure cookies
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '50kb' }));
app.use(cookieParser());

// Only needed if you host the client on a different origin than the API.
if (process.env.CLIENT_URL) {
  app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
}

app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// Connect lazily so serverless cold starts only pay for it when needed.
app.use(
  '/api',
  asyncHandler(async (req, res, next) => {
    await connectDB();
    next();
  })
);

app.use('/api/auth', authRoutes);
app.use('/api/entries', entryRoutes);

app.use('/api', notFound);
app.use(errorHandler);

export default app;
