import { after,before,test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomBytes,randomUUID } from 'node:crypto';
import { adminSettings,setOnlyAdmin } from '../backend/accounts/admin.js';
import { createApp } from '../backend/app.js';
import { openDatabase } from '../backend/database/db.js';

const folder = mkdtempSync(join(tmpdir(),'bloom-test-'));
const path = join(folder,'store.db');
const secret = randomBytes(48).toString('hex');
let db,server,base;

async function start() {
 db = openDatabase(path);
 server = createApp(db,secret).listen(0,'127.0.0.1');
 await once(server,'listening');
 base = 'http://127.0.0.1:' + server.address().port + '/api';
}
async function stop() {
 await new Promise((resolve,reject) => server.close(error => error ? reject(error) : resolve()));
 db.close();
}
async function request(path,status,{ method = 'GET',body,token } = {}) {
 const response = await fetch(base + path,{ method,headers: {
  ...(token ? { Authorization: 'Bearer ' + token } : {}),
  ...(body !== undefined ? { 'Content-Type': 'application/json' } : {})
 },body: body === undefined ? undefined : JSON.stringify(body) });
 const data = response.status === 204 ? null : await response.json();
 assert.equal(response.status,status,JSON.stringify(data));
 return data;
}

before(start);
after(async () => {
 try { await stop(); } finally { rmSync(folder,{ recursive: true,force: true }); }
});

const password = 'LocalTestPassword123!';
const credentials = email => ({ email,password });
const registration = email => ({ ...credentials(email),name: 'Sample Customer',confirmPassword: password,role: 'admin' });
const register = email => request('/auth/register',201,{ method: 'POST',body: registration(email) });
const login = (email,override = {}) => request('/auth/login',200,{ method: 'POST',body: { ...credentials(email),...override } });
const update = (method,token,body) => ({ method,token,body });
const adminEmail = 'admin@example.test';

test('health and seed catalogue, including search, category and price sorting',async () => {
 assert.equal((await request('/health',200)).database,'sqlite');
 const { items } = await request('/products',200);
 assert.equal(items.length,9);
 assert.equal(items[0].price,149900);
 const filtered = await request('/products?category=Electronics&sort=low',200);
 assert.deepEqual(filtered.items.map(item => item.price),[89900,149900,249900]);
 assert.equal((await request('/products?search=NOTEB',200)).items[0].name,'Pastel Notebook');
 assert.equal((await request('/products?search=absent',200)).items.length,0);
});

test('registration, roles, profile validation, password change and logout',async () => {
 const email = 'profile@example.test';
 await request('/auth/register',400,update('POST',null,{ ...registration(email),confirmPassword: 'invalid' }));
 const { user,token } = await register(email);
 assert.equal(user.role,'customer');
 await request('/auth/login',403,update('POST',null,{ ...credentials(email),role: 'admin' }));
 await request('/auth/login',400,update('POST',null,{ ...credentials(email),role: 'invalid' }));
 assert.equal((await login(email,{ role: 'customer' })).user.role,'customer');
 assert.equal(user.password_hash,undefined);
 assert.notEqual(db.prepare('SELECT password_hash FROM users WHERE id=?').get(user.id).password_hash,password);
 await request('/auth/register',409,update('POST',null,registration('PROFILE@example.test')));
 await request('/auth/me',401);
 await request('/auth/me',401,{ token: 'invalid-jwt' });
 await request('/stats',403,{ token });
 await request('/products',403,update('POST',token,{}));
 const changedEmail = 'updated@example.test';
 const profile = { name: 'Updated Name',email: changedEmail,phone: '+91 9999999999',address: '16 Bloom Street' };
 await request('/auth/me',400,update('PATCH',token,{ ...profile,phone: 'invalid' }));
 assert.equal((await request('/auth/me',200,update('PATCH',token,profile))).email,changedEmail);
 const nextPassword = 'UpdatedPassword456!';
 const details = { password: nextPassword,confirmPassword: nextPassword };
 await request('/auth/password',400,update('POST',token,{ ...details,currentPassword: 'wrongpassword' }));
 const next = await request('/auth/password',200,update('POST',token,{ ...details,currentPassword: password }));
 await request('/auth/me',401,{ token });
 assert.equal((await request('/auth/me',200,{ token: next.token })).name,profile.name);
 await request('/auth/login',401,update('POST',null,credentials(changedEmail)));
 const signedIn = await login(changedEmail,{ password: nextPassword });
 await request('/auth/logout',204,update('POST',signedIn.token));
 await request('/auth/me',401,{ token: signedIn.token });
});

test('admin CRUD, stock limits, isolated carts and wishlists, order rollback, retry, cancellation and persistence',async () => {
 assert.throws(() => adminSettings({}),/ADMIN_NAME/);
 const input = { ADMIN_NAME: 'Local Admin',ADMIN_EMAIL: adminEmail,ADMIN_PASSWORD: password };
 const oldAdmin = setOnlyAdmin(db,adminSettings({ ...input,ADMIN_EMAIL: 'old-admin@example.test' }));
 const { token: formerToken } = await login('old-admin@example.test',{ role: 'admin' });
 const adminId = setOnlyAdmin(db,adminSettings(input));
 assert.equal(setOnlyAdmin(db,adminSettings(input)),adminId);
 assert.equal(db.prepare('SELECT role FROM users WHERE id=?').get(oldAdmin).role,'customer');
 await request('/stats',401,{ token: formerToken });
 await request('/auth/login',403,update('POST',null,{ ...credentials(adminEmail),role: 'customer' }));
 const { token: admin } = await login(adminEmail,{ role: 'admin' });
 const { token: customer } = await register('shopper@example.test');
 const { token: other } = await register('other@example.test');
 const product = { name: 'Test pouch',description: 'A test product',category: 'Accessories',price: 11235,stock: 2,image: '/bloom.svg' };
 const added = await request('/products',201,update('POST',admin,product));
 const productPath = '/products/' + added.id;
 const cart = '/cart/' + added.id;
 const wish = '/wishlist/' + added.id;
 await request(productPath,403,update('DELETE',customer));
 await request(productPath,400,update('PUT',admin,{ ...product,price: 1.5 }));
 assert.equal((await request(productPath,200,update('PUT',admin,{ ...product,name: 'Fresh pouch' }))).name,'Fresh pouch');

 await request(wish,200,update('PUT',customer));
 assert.equal((await request(wish,200,update('PUT',customer))).length,1);
 assert.deepEqual(await request('/wishlist',200,{ token: other }),[]);
 await request('/auth/logout',204,update('POST',customer));
 const { token } = await login('shopper@example.test');
 assert.equal((await request('/wishlist',200,{ token })).length,1);
 const moved = await request(wish + '/move',200,update('POST',token));
 assert.equal(moved.cart[0].quantity,1);
 assert.deepEqual(moved.wishlist,[]);
 await request(cart,409,update('PUT',token,{ quantity: 3 }));
 await request(cart,200,update('PUT',token,{ quantity: 2 }));
 assert.deepEqual(await request('/cart',200,{ token: other }),[]);
 await request('/cart/1',200,update('POST',token));
 await request(cart,200,update('PUT',other,{ quantity: 2 }));
 await request('/auth/logout',204,update('POST',other));
 const { token: otherToken } = await login('other@example.test');
 assert.equal((await request('/cart',200,{ token: otherToken }))[0].quantity,2);
 await request(productPath,200,update('PUT',admin,{ ...product,name: 'Fresh pouch',stock: 1 }));
 const details = { address: '16 Bloom Street',requestKey: randomUUID(),paymentMethod: 'Cash on Delivery' };
 await request('/orders',409,update('POST',token,details));
 assert.equal((await request('/products/1',200)).stock,15);
 assert.equal((await request('/cart',200,{ token })).length,2);
 assert.deepEqual(await request('/orders',200,{ token }),[]);

 await request(productPath,200,update('PUT',admin,{ ...product,name: 'Fresh pouch' }));
 const delivery = { recipient: 'Demo Recipient',phone: '+91 9999999999',street: '16 Bloom Street',
  landmark: 'Library',city: 'Pune',state: 'Maharashtra',country: 'India',postal: '411001',
  pin: { lat: 18.5204,lon: 73.8567 } };
 await request('/orders',400,update('POST',token,{ ...details,delivery: { ...delivery,postal: '123' } }));
 await request('/orders',400,update('POST',token,{ ...details,delivery: { ...delivery,pin: { lat: 100,lon: 73 } } }));
 const order = await request('/orders',201,update('POST',token,{ ...details,delivery,total_amount: 1 }));
 assert.equal(order.total_amount,172370);
 assert.match(order.delivery_address,/Landmark: Library\nPune, Maharashtra 411001\nIndia\nMap pin: 18\.520400, 73\.856700/);
 assert.equal((await request('/orders',200,update('POST',token,details))).id,order.id);
 assert.equal((await request('/orders/checkout/' + details.requestKey,200,{ token })).id,order.id);
 await request('/orders/checkout/' + details.requestKey,404,{ token: otherToken });
 assert.equal((await request(productPath,200)).stock,0);
 assert.deepEqual(await request('/cart',200,{ token }),[]);
 await request('/orders',409,update('POST',otherToken,{ ...details,requestKey: randomUUID() }));
 const orderPath = '/orders/' + order.id;
 await request(orderPath,404,{ token: otherToken });
 await request(orderPath + '/invoice',401);
 await request(orderPath + '/invoice',404,{ token: otherToken });
 await request(orderPath,403,update('PATCH',token,{ status: 'Cancelled' }));
 await request(orderPath,200,update('PATCH',admin,{ status: 'Confirmed' }));
 await request(orderPath,200,update('PATCH',admin,{ status: 'Cancelled' }));
 await request(orderPath,200,update('PATCH',admin,{ status: 'Cancelled' }));
 assert.equal((await request(productPath,200)).stock,2);
 await request(orderPath,409,update('PATCH',admin,{ status: 'Shipped' }));

 await request(productPath,204,update('DELETE',admin));
 await request('/products/9',204,update('DELETE',admin));
 await request('/wishlist/2',200,update('PUT',token));
 await request('/cart/2',200,update('POST',token));
 await stop();
 await start();
 assert.equal((await request('/cart',200,{ token }))[0].id,2);
 assert.equal((await request('/wishlist',200,{ token }))[0].id,2);
 const historical = await request(orderPath,200,{ token });
 const snapshot = historical.items.find(item => item.product_name === 'Fresh pouch');
 assert.equal(snapshot.product_id,null);
 assert.equal(snapshot.unit_price,11235);
 assert.equal(historical.status,'Cancelled');
 for (const authorizedToken of [token,admin]) {
  const response = await fetch(base + orderPath + '/invoice',{ headers: { Authorization: 'Bearer ' + authorizedToken } });
  assert.equal(response.status,200);
  assert.match(response.headers.get('content-type'),/^application\/pdf/);
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.match(response.headers.get('content-disposition'),new RegExp('bloom-store-invoice-' + order.id + '\\.pdf'));
  assert.equal(Buffer.from(await response.arrayBuffer()).subarray(0,5).toString(),'%PDF-');
 }
 await request('/products/9',404);
 const stats = await request('/stats',200,{ token: admin });
 assert.equal(stats.products,8);
 assert.equal(stats.orders,1);

 const smallProduct = await request('/products',201,update('POST',admin,{ ...product,stock: 1 }));
 await request('/cart/' + smallProduct.id,200,update('POST',token));
 await request('/cart/' + smallProduct.id,200,update('POST',otherToken));
 const orders = await Promise.all([token,otherToken].map(async auth => {
  const response = await fetch(base + '/orders',{
   method: 'POST',headers: { Authorization: 'Bearer ' + auth,'Content-Type': 'application/json' },
   body: JSON.stringify({ ...details,requestKey: randomUUID() })
  });
  return { status: response.status,data: await response.json() };
 }));
 assert.deepEqual(orders.map(result => result.status).sort(),[201,409]);
 const fulfilled = '/orders/' + orders.find(result => result.status === 201).data.id;
 for (const status of ['Confirmed','Shipped','Delivered']) {
  assert.equal((await request(fulfilled,200,update('PATCH',admin,{ status }))).status,status);
 }
 await request(fulfilled,409,update('PATCH',admin,{ status: 'Cancelled' }));
});

test('repeated authentication failures are rate limited',async () => {
 let rateLimited = false;
 for (let attempt = 0; attempt < 21; attempt++) {
  const response = await fetch(base + '/auth/login',{
   method: 'POST',headers: { 'Content-Type': 'application/json' },
   body: JSON.stringify(credentials('missing@example.test'))
  });
  await response.arrayBuffer();
  if (response.status === 429) {
   assert.ok(Number(response.headers.get('retry-after')) > 0);
   rateLimited = true;
   break;
  }
  assert.equal(response.status,401);
 }
 assert.ok(rateLimited);
});
