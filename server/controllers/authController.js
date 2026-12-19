import bcrypt from 'bcryptjs';
import { z } from 'zod';
import User, { LOCALES } from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/http.js';
import { issueToken, clearToken, userFromRequest } from '../utils/token.js';

const email = z.string().trim().toLowerCase().email().max(120);
const password = z.string().min(8).max(72); // bcrypt only reads the first 72 bytes

const registerSchema = z.object({
  name: z.string().trim().min(1).max(60),
  email,
  password,
  locale: z.enum(LOCALES).optional(),
  theme: z.enum(['light', 'dark']).optional(),
});

const loginSchema = z.object({ email, password: z.string().min(1).max(72) });

const prefsSchema = z.object({
  locale: z.enum(LOCALES).optional(),
  theme: z.enum(['light', 'dark']).optional(),
});

// Used to keep login timing similar whether or not the email exists.
const DUMMY_HASH = bcrypt.hashSync('marginalia-dummy-password', 10);

export const register = asyncHandler(async (req, res) => {
  const data = registerSchema.parse(req.body);

  if (await User.exists({ email: data.email })) throw new ApiError(409, 'EMAIL_TAKEN');

  const user = await User.create({ ...data, password: await bcrypt.hash(data.password, 10) });
  issueToken(res, user._id);
  res.status(201).json({ user: user.toPublic() });
});

export const login = asyncHandler(async (req, res) => {
  const data = loginSchema.parse(req.body);

  const user = await User.findOne({ email: data.email }).select('+password');
  const ok = await bcrypt.compare(data.password, user?.password ?? DUMMY_HASH);
  if (!user || !ok) throw new ApiError(401, 'INVALID_CREDENTIALS');

  issueToken(res, user._id);
  res.json({ user: user.toPublic() });
});

export const logout = (req, res) => {
  clearToken(res);
  res.json({ ok: true });
};

// Returns { user: null } for guests so the client can boot without a 401 in the console.
export const me = asyncHandler(async (req, res) => {
  const user = await userFromRequest(req);
  res.json({ user: user ? user.toPublic() : null });
});

export const updatePreferences = asyncHandler(async (req, res) => {
  const data = prefsSchema.parse(req.body);
  Object.assign(req.user, data);
  await req.user.save();
  res.json({ user: req.user.toPublic() });
});
