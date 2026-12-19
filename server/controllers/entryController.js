import { z } from 'zod';
import Entry, { KINDS, ENTRY_LANGS } from '../models/Entry.js';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/http.js';

/* ---------- helpers ---------- */

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normTags = (tags = []) => [
  ...new Set(
    tags
      .map((t) => t.replace(/^#/, '').trim().toLowerCase().slice(0, 24))
      .filter(Boolean)
  ),
].slice(0, 8);

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const dayParam = (v) => (typeof v === 'string' && DAY_RE.test(v) ? v : new Date().toISOString().slice(0, 10));

function safeTimeZone(tz) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return tz;
  } catch {
    return 'UTC';
  }
}

const stepBack = (dayStr) => new Date(Date.parse(`${dayStr}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);

/* ---------- validation ---------- */

const fields = {
  kind: z.enum(KINDS),
  text: z.string().trim().min(1).max(2000),
  source: z.string().trim().max(120),
  lang: z.enum(ENTRY_LANGS),
  tags: z.array(z.string().max(60)).max(20),
};

const createSchema = z.object({
  kind: fields.kind.default('quote'),
  text: fields.text,
  source: fields.source.default(''),
  lang: fields.lang.default('en'),
  tags: fields.tags.default([]),
});

const updateSchema = z.object({ ...fields, favorite: z.boolean() }).partial();

const marginSchema = z.object({ text: z.string().trim().min(1).max(500) });

const listSchema = z.object({
  q: z.string().trim().max(100).optional(),
  kind: z.enum(KINDS).optional().catch(undefined),
  tag: z.string().trim().max(60).optional(),
  favorite: z.enum(['true', 'false']).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
  limit: z.coerce.number().int().min(1).max(50).catch(20),
});

/* ---------- CRUD ---------- */

export const listEntries = asyncHandler(async (req, res) => {
  const { q, kind, tag, favorite, page, limit } = listSchema.parse(req.query);

  const filter = { user: req.user._id };
  if (kind) filter.kind = kind;
  if (tag) filter.tags = tag.toLowerCase();
  if (favorite === 'true') filter.favorite = true;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ text: rx }, { source: rx }, { tags: rx }, { 'margins.text': rx }];
  }

  const [items, total] = await Promise.all([
    Entry.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Entry.countDocuments(filter),
  ]);

  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

export const createEntry = asyncHandler(async (req, res) => {
  const data = createSchema.parse(req.body);
  data.tags = normTags(data.tags);
  const entry = await Entry.create({ ...data, user: req.user._id });
  res.status(201).json({ entry });
});

export const updateEntry = asyncHandler(async (req, res) => {
  const data = updateSchema.parse(req.body);
  if (data.tags) data.tags = normTags(data.tags);

  const entry = await Entry.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: data },
    { new: true, runValidators: true }
  ).lean();
  if (!entry) throw new ApiError(404, 'NOT_FOUND');
  res.json({ entry });
});

export const deleteEntry = asyncHandler(async (req, res) => {
  const entry = await Entry.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!entry) throw new ApiError(404, 'NOT_FOUND');
  res.json({ ok: true });
});

/* ---------- margin notes ---------- */

export const addMargin = asyncHandler(async (req, res) => {
  const { text } = marginSchema.parse(req.body);
  const entry = await Entry.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $push: { margins: { text, createdAt: new Date() } } },
    { new: true, runValidators: true }
  ).lean();
  if (!entry) throw new ApiError(404, 'NOT_FOUND');
  res.status(201).json({ entry });
});

export const deleteMargin = asyncHandler(async (req, res) => {
  const entry = await Entry.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $pull: { margins: { _id: req.params.marginId } } },
    { new: true }
  ).lean();
  if (!entry) throw new ApiError(404, 'NOT_FOUND');
  res.json({ entry });
});

/* ---------- the daily return ---------- */

// Picks from the entries that have rested longest (never-returned first),
// preferring ones older than a day, with a little randomness so it feels alive.
async function pickReturn(userId, excludeId) {
  const base = { user: userId };
  if (excludeId) base._id = { $ne: excludeId };

  const pool = (extra) =>
    Entry.aggregate([
      { $match: { ...base, ...extra } },
      { $addFields: { _rest: { $ifNull: ['$lastReturnedAt', new Date(0)] } } },
      { $sort: { _rest: 1 } },
      { $limit: 8 },
      { $project: { _rest: 0 } },
    ]);

  let candidates = await pool({ createdAt: { $lt: new Date(Date.now() - 864e5) } });
  if (!candidates.length) candidates = await pool({});
  if (!candidates.length) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

async function setReturn(user, entry, day) {
  await Promise.all([
    Entry.updateOne({ _id: entry._id }, { $set: { lastReturnedAt: new Date() } }),
    User.updateOne({ _id: user._id }, { $set: { returnDay: day, returnEntry: entry._id } }),
  ]);
}

export const todayReturn = asyncHandler(async (req, res) => {
  const day = dayParam(req.query.day);
  const { user } = req;

  if (user.returnDay === day && user.returnEntry) {
    const current = await Entry.findOne({ _id: user.returnEntry, user: user._id }).lean();
    if (current) return res.json({ entry: current });
  }

  const entry = await pickReturn(user._id);
  if (entry) await setReturn(user, entry, day);
  res.json({ entry });
});

export const anotherReturn = asyncHandler(async (req, res) => {
  const day = dayParam(req.body?.day);
  const { user } = req;

  const entry = await pickReturn(user._id, user.returnEntry);
  if (entry) await setReturn(user, entry, day);
  res.json({ entry });
});

/* ---------- stats, tags, export ---------- */

export const stats = asyncHandler(async (req, res) => {
  const tz = safeTimeZone(String(req.query.tz || 'UTC'));
  const user = req.user._id;
  const since = new Date(Date.now() - 400 * 864e5);

  const [perDay, total, tags] = await Promise.all([
    Entry.aggregate([
      { $match: { user, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: tz } }, n: { $sum: 1 } } },
    ]),
    Entry.countDocuments({ user }),
    Entry.aggregate([
      { $match: { user } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', n: { $sum: 1 } } },
      { $sort: { n: -1, _id: 1 } },
      { $limit: 20 },
    ]),
  ]);

  const days = Object.fromEntries(perDay.map((d) => [d._id, d.n]));

  // Streak: consecutive days with at least one entry, ending today (or yesterday).
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  let cursor = days[today] ? today : stepBack(today);
  let streak = 0;
  while (days[cursor]) {
    streak += 1;
    cursor = stepBack(cursor);
  }

  res.json({ total, streak, days, tags: tags.map((t) => ({ tag: t._id, count: t.n })) });
});

export const exportEntries = asyncHandler(async (req, res) => {
  const items = await Entry.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(5000).lean();
  res.json({ items });
});
