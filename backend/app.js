import express from 'express';
import { accounts } from './routes/accounts.js';
import { products } from './routes/products.js';
import { shopping } from './routes/shop.js';
import { HttpError } from './validation.js';

export function createApp(db, secret) {
 const app = express();
 app.disable('x-powered-by');
 app.use((_req,res,next) => {
  res.set('X-Content-Type-Options','nosniff');
  res.set('Cache-Control','no-store');
  next();
 });
 app.use(express.json({ limit: '16kb' }));
 app.get('/api/health', (_req,res) => {
  db.prepare('SELECT 1').get();
  res.json({ status: 'ok', database: 'sqlite' });
 });
 app.use('/api/auth', accounts(db,secret));
 app.use('/api/products', products(db,secret));
 app.use('/api', shopping(db,secret));
 app.use((_req,res) => res.status(404).json({ error: 'Endpoint not found.' }));
 app.use((error,_req,res,next) => {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON request.' });
  if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' });
  console.error('API request failed.', error.code || error.name);
  res.status(500).json({ error: 'An unexpected error occurred. Please retry.' });
 });
 return app;
}
