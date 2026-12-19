import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const COOKIE = 'marginalia_token';
const WEEK = 7 * 24 * 60 * 60 * 1000;
const isProd = () => process.env.NODE_ENV === 'production' || !!process.env.VERCEL;

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 16) throw new Error('JWT_SECRET must be set (16+ characters)');
  return s;
}

const cookieBase = () => ({ httpOnly: true, sameSite: 'lax', secure: isProd(), path: '/' });

export function issueToken(res, userId) {
  const token = jwt.sign({ sub: String(userId) }, secret(), { expiresIn: '7d' });
  res.cookie(COOKIE, token, { ...cookieBase(), maxAge: WEEK });
}

export function clearToken(res) {
  res.clearCookie(COOKIE, cookieBase());
}

export async function userFromRequest(req) {
  const token = req.cookies?.[COOKIE];
  if (!token) return null;
  try {
    const { sub } = jwt.verify(token, secret());
    return await User.findById(sub);
  } catch {
    return null;
  }
}
