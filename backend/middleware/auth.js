import jwt from 'jsonwebtoken';
import { check } from '../validation.js';

export const userColumns = 'id,name,email,role,phone,address,created_at,updated_at';
const issuer = 'bloom-store';

export function sessionToken(user, secret) {
 return jwt.sign({ version: user.session_version }, secret, {
  algorithm: 'HS256', subject: String(user.id), expiresIn: '7d', issuer
 });
}

export function authenticate(db, secret) {
 return (req, _res, next) => {
  const header = req.get('Authorization') || '';
  check(header.startsWith('Bearer '), 'Please sign in to continue.', 401);
  let claims;
  try {
   claims = jwt.verify(header.slice(7), secret, { algorithms: ['HS256'], issuer });
  } catch {
   check(false, 'Your session has expired. Please sign in again.', 401);
  }
  req.user = db.prepare('SELECT ' + userColumns + ',session_version FROM users WHERE id=?').get(claims.sub);
  check(req.user && req.user.session_version === claims.version, 'Please sign in again.', 401);
  next();
 };
}

export function authorize(role) {
 return (req, _res, next) => {
  check(req.user.role === role, 'You do not have permission for this action.', 403);
  next();
 };
}

export function limitAuthentication() {
 const attempts = new Map();
 const windowMs = 15 * 60 * 1000;
 return (req, res, next) => {
  const now = Date.now();
  for (const [key, entry] of attempts) {
   if (entry.until <= now) attempts.delete(key);
  }
  const key = req.ip;
  const entry = attempts.get(key) || { count: 0, until: now + windowMs };
  entry.count++;
  attempts.set(key, entry);
  if (entry.count > 20) res.set('Retry-After', String(Math.ceil((entry.until - now) / 1000)));
  check(entry.count <= 20, 'Too many attempts. Try again in 15 minutes.', 429);
  next();
 };
}
