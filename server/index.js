// Local development / self-hosting entry. On Vercel, api/index.js is used instead.
import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import app from './app.js';
import { connectDB } from './config/db.js';

const port = process.env.PORT || 5000;
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../client/dist');

// When the client has been built, serve it too (handy for non-Vercel hosting).
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

try {
  await connectDB();
  console.log('MongoDB connected');
} catch (err) {
  console.error('MongoDB connection failed:', err.message);
  console.error('Check MONGODB_URI in your .env file.');
}

app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
