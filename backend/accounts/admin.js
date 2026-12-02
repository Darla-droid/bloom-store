import bcrypt from 'bcryptjs';
import { transaction } from '../database/db.js';
import { check,emailAddress,field,passwordValue } from '../validation.js';

export function adminSettings(env) {
 return {
  name: field(env.ADMIN_NAME,'ADMIN_NAME',2,100),
  email: emailAddress(env.ADMIN_EMAIL),
  password: passwordValue(env.ADMIN_PASSWORD)
 };
}

export function setOnlyAdmin(db,{ name,email,password }) {
 const hash = bcrypt.hashSync(password,10);
 return transaction(db,() => {
  db.prepare(`UPDATE users SET role='customer',session_version=session_version+1,updated_at=CURRENT_TIMESTAMP
   WHERE role='admin' AND email<>?`).run(email);
  db.prepare(`INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,'admin')
   ON CONFLICT(email) DO UPDATE SET role='admin',password_hash=excluded.password_hash,
   session_version=users.session_version+1,updated_at=CURRENT_TIMESTAMP`).run(name,email,hash);
  const admin = db.prepare("SELECT id FROM users WHERE email=? AND role='admin'").get(email);
  check(admin, 'Admin setup failed.');
  return admin.id;
 });
}
