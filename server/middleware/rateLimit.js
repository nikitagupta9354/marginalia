import rateLimit from 'express-rate-limit';

// Note: in-memory counters are per serverless instance. That is enough to slow
// down casual brute force; use a shared store (e.g. Upstash) for strict limits.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ code: 'RATE_LIMIT' }),
});
