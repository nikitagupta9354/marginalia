// Vercel serverless entry. vercel.json rewrites every /api/* request here,
// and Express handles the routing from the original URL.
import app from '../server/app.js';

export default app;
