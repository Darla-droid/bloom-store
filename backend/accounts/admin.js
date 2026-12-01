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

export function createAdmin(db,{ name,email,password }) {
 const hash = bcrypt.hashSync(password,10);
 return transaction(db,() => {
  check(!db.prepare('SELECT id FROM users WHERE email=?').get(email),'An account already uses this email.',409);
  return db.prepare("INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,'admin')")
   .run(name,email,hash).lastInsertRowid;
 });
}
