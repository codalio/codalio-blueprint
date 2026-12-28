import { createHmac, randomBytes } from 'node:crypto';
import { db } from './db.js';

// Without APP_SECRET, use a random one: logins still work, but everyone is logged out on restart.
const SECRET = process.env.APP_SECRET || randomBytes(32).toString('hex');

const sign = (value) => createHmac('sha256', SECRET).update(value).digest('hex');

export function makeToken(userId) {
  return userId + '.' + sign(String(userId));
}

// Every /api route except login needs a signed-in user.
export function requireLogin(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  const [id, signature] = token.split('.');
  if (!id || signature !== sign(id)) return res.status(401).json({ error: 'Please log in' });
  req.user = db.prepare('SELECT id, name, email, role, loyalty FROM users WHERE id = ?').get(Number(id));
  if (!req.user) return res.status(401).json({ error: 'Please log in' });
  next();
}
