import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { check, field, integer } from '../validation.js';

export function products(db, secret) {
 const router = Router();
 const product = db.prepare('SELECT * FROM products WHERE id=?');
 router.get('/', (req, res) => {
  const search = field(req.query.search, 'Search', 0, 100);
  const category = field(req.query.category, 'Category', 0, 80);
  const sort = { low: 'price ASC,id ASC', high: 'price DESC,id ASC', newest: 'id DESC' };
  const order = Object.hasOwn(sort, req.query.sort) ? sort[req.query.sort] : 'id ASC';
  const items = db.prepare(`SELECT * FROM products WHERE instr(lower(name),lower(?)) > 0
   AND (? = '' OR category=?) ORDER BY ${order}`).all(search, category, category);
  const categories = db.prepare('SELECT DISTINCT category FROM products ORDER BY category').all().map(row => row.category);
  res.json({ items, categories });
 });
 router.get('/:id', (req, res) => {
  const item = product.get(integer(req.params.id, 'product ID'));
  check(item, 'Product not found.', 404);
  res.json(item);
 });
 router.use(authenticate(db, secret), authorize('admin'));
 function values(body) {
  check(body && typeof body === 'object', 'Enter product details.');
  const image = field(body.image, 'Image path', 0, 200) || '/bloom.svg';
  check(/^\/(?:products\/[a-z0-9_-]+\.(?:svg|webp|png|jpe?g)|bloom\.svg)$/i.test(image),
   'Use a local image path such as /products/mug.svg.');
  return [
   field(body.name,'Product name',2,120), field(body.description,'Description',5,1500),
   field(body.category,'Category',2,80), integer(body.price,'price in paise',1,100_000_000),
   integer(body.stock,'stock',0,1_000_000), image
  ];
 }
 router.post('/', (req, res) => {
  const { lastInsertRowid } = db.prepare('INSERT INTO products(name,description,category,price,stock,image) VALUES(?,?,?,?,?,?)')
   .run(...values(req.body));
  res.status(201).json(product.get(lastInsertRowid));
 });
 router.put('/:id', (req, res) => {
  const id = integer(req.params.id, 'product ID');
  check(db.prepare(`UPDATE products SET name=?,description=?,category=?,price=?,stock=?,image=?,updated_at=CURRENT_TIMESTAMP
   WHERE id=?`).run(...values(req.body),id).changes, 'Product not found.', 404);
  res.json(product.get(id));
 });
 router.delete('/:id', (req, res) => {
  check(db.prepare('DELETE FROM products WHERE id=?').run(integer(req.params.id,'product ID')).changes, 'Product not found.', 404);
  res.sendStatus(204);
 });
 return router;
}
