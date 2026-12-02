import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { authenticate, limitAuthentication, sessionToken, userColumns } from '../middleware/auth.js';
import { check, emailAddress, field, passwordValue } from '../validation.js';

export function accounts(db, secret) {
 const router = Router();
 const limit = limitAuthentication();
 const byEmail = db.prepare('SELECT * FROM users WHERE email=?');
 const profile = db.prepare('SELECT ' + userColumns + ' FROM users WHERE id=?');

 router.post('/register', limit, async (req, res) => {
  const { name, email, password, confirmPassword } = req.body || {};
  const validName = field(name, 'Full name', 2, 100);
  const validEmail = emailAddress(email);
  const validPassword = passwordValue(password);
  check(password === confirmPassword, 'Passwords do not match.');
  check(!byEmail.get(validEmail), 'An account already uses this email.', 409);
  const hash = await bcrypt.hash(validPassword, 10);
  check(!byEmail.get(validEmail), 'An account already uses this email.', 409);
  const result = db.prepare("INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,'customer')")
   .run(validName, validEmail, hash);
  res.status(201).json({ user: profile.get(result.lastInsertRowid), token: sessionToken(byEmail.get(validEmail), secret) });
 });

 router.post('/login', limit, async (req, res) => {
  const email = emailAddress(req.body?.email);
  const password = passwordValue(req.body?.password);
  const role = req.body?.role;
  check(role === undefined || role === 'customer' || role === 'admin', 'Choose Customer or Admin.');
  const user = byEmail.get(email);
  check(user && await bcrypt.compare(password, user.password_hash), 'Email or password is incorrect.', 401);
  check(role === undefined || role === user.role, 'This account cannot sign in with the selected role.', 403);
  res.json({ user: profile.get(user.id), token: sessionToken(user, secret) });
 });

 router.use(authenticate(db, secret));
 router.get('/me', (req, res) => res.json(profile.get(req.user.id)));
 router.patch('/me', (req, res) => {
  const { name, email, phone, address } = req.body || {};
  const id = req.user.id;
  const validName = field(name, 'Full name', 2, 100);
  const validEmail = emailAddress(email);
  const validPhone = field(phone, 'Phone', 0, 25);
  const validAddress = field(address, 'Delivery address', 0, 500);
  check(!validPhone || /^\+?[\d ()-]{7,25}$/.test(validPhone) && validPhone.replace(/\D/g, '').length >= 7,
   'Enter a valid phone number.');
  const existing = byEmail.get(validEmail);
  check(!existing || existing.id === id, 'An account already uses this email.', 409);
  db.prepare('UPDATE users SET name=?,email=?,phone=?,address=?,updated_at=CURRENT_TIMESTAMP WHERE id=?')
   .run(validName, validEmail, validPhone, validAddress, id);
  res.json(profile.get(id));
 });

 router.post('/password', limit, async (req, res) => {
  const { currentPassword, password, confirmPassword } = req.body || {};
  const nextPassword = passwordValue(password);
  check(password === confirmPassword, 'Passwords do not match.');
  const user = db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);
  check(await bcrypt.compare(passwordValue(currentPassword), user.password_hash), 'Current password is incorrect.', 400);
  const hash = await bcrypt.hash(nextPassword, 10);
  const result = db.prepare(`UPDATE users SET password_hash=?,session_version=session_version+1,updated_at=CURRENT_TIMESTAMP
   WHERE id=? AND session_version=?`).run(hash, user.id, user.session_version);
  check(result.changes, 'Your password changed. Please sign in again.', 409);
  res.json({ token: sessionToken({ ...user, session_version: user.session_version + 1 }, secret) });
 });

 router.post('/logout', (req, res) => {
  db.prepare('UPDATE users SET session_version=session_version+1 WHERE id=?').run(req.user.id);
  res.sendStatus(204);
 });
 return router;
}
