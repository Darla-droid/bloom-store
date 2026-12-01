import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const envPath = fileURLToPath(new URL('../.env', import.meta.url));
try { process.loadEnvFile(envPath); } catch (error) {
 if (error.code !== 'ENOENT') throw error;
}

export const port = Number(process.env.PORT || 5000);

export function localSecret() {
 const configured = process.env.JWT_SECRET?.trim();
 if (configured) {
  if (configured.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters.');
  return configured;
 }
 const directory = new URL('../data/', import.meta.url);
 const secretPath = new URL('jwt-secret', directory);
 mkdirSync(directory, { recursive: true });
 try {
  writeFileSync(secretPath, randomBytes(48).toString('hex'), { flag: 'wx', mode: 0o600 });
 } catch (error) {
  if (error.code !== 'EEXIST') throw error;
 }
 const secret = readFileSync(secretPath, 'utf8').trim();
 if (secret.length < 32) throw new Error('The generated local JWT secret is invalid.');
 return secret;
}
