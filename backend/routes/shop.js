import { Router } from 'express';
import { deliveryAddress } from '../accounts/delivery.js';
import { invoicePdf } from '../orders/invoice.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { transaction } from '../database/db.js';
import { check, field, integer } from '../validation.js';

const statuses = {
 Pending: ['Confirmed','Cancelled'], Confirmed: ['Shipped','Cancelled'],
 Shipped: ['Delivered'], Delivered: [], Cancelled: []
};

export function shopping(db, secret) {
 const router = Router();
 const cart = db.prepare(`SELECT p.*,c.quantity FROM cart_items c JOIN products p ON p.id=c.product_id
  WHERE c.user_id=? ORDER BY c.id`);
 const wishlist = db.prepare(`SELECT p.* FROM wishlist_items w JOIN products p ON p.id=w.product_id
  WHERE w.user_id=? ORDER BY w.id`);
 const getOrder = db.prepare(`SELECT o.id,o.user_id,o.total_amount,o.delivery_address,o.payment_method,o.status,o.created_at,
  u.name AS customer_name,u.email AS customer_email FROM orders o JOIN users u ON u.id=o.user_id WHERE o.id=?`);
 const items = db.prepare('SELECT * FROM order_items WHERE order_id=? ORDER BY id');
 const stock = db.prepare('SELECT stock FROM products WHERE id=?');
 const cartQuantity = db.prepare('SELECT quantity FROM cart_items WHERE user_id=? AND product_id=?');
 const deleteWish = db.prepare('DELETE FROM wishlist_items WHERE user_id=? AND product_id=?');
 const upsertCart = db.prepare(`INSERT INTO cart_items(user_id,product_id,quantity) VALUES(?,?,?)
  ON CONFLICT(user_id,product_id) DO UPDATE SET quantity=excluded.quantity`);
 const detail = id => ({ ...getOrder.get(id), items: items.all(id) });

 function setQuantity(userId, productId, quantity) {
  const product = stock.get(productId);
  check(product, 'Product not found.', 404);
  check(product.stock >= quantity, 'Only ' + product.stock + ' available in stock.', 409);
  upsertCart.run(userId, productId, quantity);
 }

 router.use(authenticate(db, secret));
 const customer = authorize('customer');
 const admin = authorize('admin');

 router.get('/cart', customer, (req,res) => res.json(cart.all(req.user.id)));
 router.post('/cart/:id', customer, (req,res) => {
  const id = integer(req.params.id,'product ID');
  const user = req.user.id;
  transaction(db, () => setQuantity(user,id,(cartQuantity.get(user,id)?.quantity || 0) + 1));
  res.json(cart.all(user));
 });
 router.put('/cart/:id', customer, (req,res) => {
  setQuantity(req.user.id,integer(req.params.id,'product ID'),integer(req.body?.quantity,'quantity'));
  res.json(cart.all(req.user.id));
 });
 router.delete('/cart/:id', customer, (req,res) => {
  db.prepare('DELETE FROM cart_items WHERE user_id=? AND product_id=?').run(req.user.id,integer(req.params.id,'product ID'));
  res.json(cart.all(req.user.id));
 });
 router.get('/wishlist', customer, (req,res) => res.json(wishlist.all(req.user.id)));
 router.put('/wishlist/:id', customer, (req,res) => {
  const id = integer(req.params.id,'product ID');
  check(stock.get(id), 'Product not found.', 404);
  db.prepare('INSERT INTO wishlist_items(user_id,product_id) VALUES(?,?) ON CONFLICT DO NOTHING').run(req.user.id,id);
  res.json(wishlist.all(req.user.id));
 });
 router.delete('/wishlist/:id', customer, (req,res) => {
  deleteWish.run(req.user.id,integer(req.params.id,'product ID'));
  res.json(wishlist.all(req.user.id));
 });
 router.post('/wishlist/:id/move', customer, (req,res) => {
  const id = integer(req.params.id,'product ID');
  const user = req.user.id;
  transaction(db, () => {
   check(deleteWish.run(user,id).changes, 'This product is no longer in your wishlist.', 404);
   setQuantity(user,id,(cartQuantity.get(user,id)?.quantity || 0) + 1);
  });
  res.json({ cart: cart.all(user), wishlist: wishlist.all(user) });
 });

 router.post('/orders', customer, (req,res) => {
  const user = req.user.id;
  const address = deliveryAddress(req.body || {});
  const key = field(req.body?.requestKey,'Checkout reference',16,100);
  check(req.body?.paymentMethod === 'Cash on Delivery', 'Select Cash on Delivery.');
  const result = transaction(db, () => {
   const existing = db.prepare('SELECT id FROM orders WHERE user_id=? AND request_key=?').get(user,key);
   if (existing) return { id: existing.id, created: false };
   const rows = cart.all(user);
   check(rows.length, 'Your shopping bag is empty.', 409);
   const total = rows.reduce((sum,row) => sum + row.price * row.quantity,0);
   check(Number.isSafeInteger(total), 'Your shopping bag total is too large.');
   const order = db.prepare('INSERT INTO orders(user_id,total_amount,delivery_address,request_key) VALUES(?,?,?,?)')
    .run(user,total,address,key);
   const reduce = db.prepare('UPDATE products SET stock=stock-?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND stock>=?');
   const insert = db.prepare('INSERT INTO order_items(order_id,product_id,product_name,unit_price,quantity) VALUES(?,?,?,?,?)');
   for (const row of rows) {
    check(reduce.run(row.quantity,row.id,row.quantity).changes, row.name + ' has insufficient stock.', 409);
    insert.run(order.lastInsertRowid,row.id,row.name,row.price,row.quantity);
   }
   db.prepare('DELETE FROM cart_items WHERE user_id=?').run(user);
   return { id: order.lastInsertRowid, created: true };
  });
  res.status(result.created ? 201 : 200).json(detail(result.id));
 });
 router.get('/orders', (req,res) => {
  const rows = req.user.role === 'admin'
   ? db.prepare('SELECT id FROM orders ORDER BY id DESC').all()
   : db.prepare('SELECT id FROM orders WHERE user_id=? ORDER BY id DESC').all(req.user.id);
  res.json(rows.map(row => detail(row.id)));
 });
 router.get('/orders/checkout/:key', customer, (req,res) => {
  const key = field(req.params.key,'Checkout reference',16,100);
  const order = db.prepare('SELECT id FROM orders WHERE user_id=? AND request_key=?').get(req.user.id,key);
  check(order, 'No order was created for this checkout.', 404);
  res.json(detail(order.id));
 });
 function visibleOrder(req) {
  const id = integer(req.params.id,'order ID');
  const order = getOrder.get(id);
  check(order && (req.user.role === 'admin' || order.user_id === req.user.id), 'Order not found.', 404);
  return { ...order,items: items.all(id) };
 }
 router.get('/orders/:id', (req,res) => {
  res.json(visibleOrder(req));
 });
 router.get('/orders/:id/invoice', async (req,res) => {
  const order = visibleOrder(req);
  const pdf = await invoicePdf(order);
  res.type('application/pdf').attachment('bloom-store-invoice-' + order.id + '.pdf').send(pdf);
 });
 router.patch('/orders/:id', admin, (req,res) => {
  const id = integer(req.params.id,'order ID');
  const status = req.body?.status;
  transaction(db, () => {
   const order = getOrder.get(id);
   check(order, 'Order not found.', 404);
   if (status === order.status) return;
   check(statuses[order.status].includes(status), 'This order cannot transition to that status.', 409);
   if (status === 'Cancelled') {
    const restore = db.prepare('UPDATE products SET stock=stock+?,updated_at=CURRENT_TIMESTAMP WHERE id=?');
    for (const item of items.all(id)) {
     if (item.product_id !== null) restore.run(item.quantity,item.product_id);
    }
   }
   db.prepare('UPDATE orders SET status=? WHERE id=?').run(status,id);
  });
  res.json(detail(id));
 });
 router.get('/stats', admin, (_req,res) => {
  res.json({
   ...db.prepare(`SELECT count(*) AS products,count(DISTINCT category) AS categories,
    coalesce(sum(stock),0) AS stock,coalesce(sum(price*stock),0) AS value,
    count(CASE WHEN stock<=5 THEN 1 END) AS lowStock FROM products`).get(),
   orders: db.prepare('SELECT count(*) AS count FROM orders').get().count
  });
 });
 return router;
}
