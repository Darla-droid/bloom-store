import { useCallback,useRef,useState } from 'react';
import { CheckCircle2,Download,Minus,Plus,Trash2 } from 'lucide-react';
import { Link,useNavigate,useParams } from 'react-router-dom';
import { useStore } from '../context/Store.jsx';
import { money,total } from '../services/api.js';
import { Empty,Feedback,Heading,ProductImage,useLoad } from '../components/ui.jsx';
import DeliveryFields from '../components/DeliveryFields.jsx';

export function Collection({ type }) {
 const { cart,wishlist,errors,loaded,refresh,changeCollection,setNotice } = useStore();
 const [busy,setBusy] = useState(false);
 const isCart = type === 'cart';
 const rows = isCart ? cart : wishlist;

 async function change(item,method,quantity,move = false) {
  setBusy(true);
  try {
   await changeCollection('/' + type + '/' + item.id + (move ? '/move' : ''),method,quantity === undefined ? undefined : { quantity });
   if (move) setNotice({ message: 'Moved to your bag.' });
  } catch (error) { setNotice({ error: true,message: error.message }); }
  finally { setBusy(false); }
 }

 return <>
  <Heading title={isCart ? 'Shopping bag' : 'Wishlist'} back="/"/>
  <Feedback loading={!loaded[type]} error={errors[type]} retry={() => refresh(type)}/>
  {loaded[type] && !rows.length && !errors[type] && <Empty title={isCart ? 'Your bag is empty' : 'Your wishlist is empty'} shop/>}
  {!!rows.length && <div className={isCart ? 'checkout-grid' : ''}>
   <div className="line-items">{rows.map(item => <article className="line-item panel" key={item.id}>
    <Link to={'/products/' + item.id}><ProductImage item={item}/></Link>
    <div className="line-info"><Link to={'/products/' + item.id}>{item.name}</Link><span>{money(item.price)}</span>
     {item.stock < (item.quantity || 1) && <span className="unavailable">{item.stock ? 'Only ' + item.stock + ' left' : 'Out of stock'}</span>}
    </div>
    {isCart ? <div className="quantity">
     <button aria-label={'Decrease ' + item.name} disabled={busy || item.quantity <= 1} onClick={() => change(item,'PUT',Math.min(item.quantity - 1,item.stock || 1))}><Minus size={15}/></button>
     <span>{item.quantity}</span>
     <button aria-label={'Increase ' + item.name} disabled={busy || item.quantity >= item.stock} onClick={() => change(item,'PUT',item.quantity + 1)}><Plus size={15}/></button>
    </div> : <button className="button secondary" disabled={busy || !item.stock} onClick={() => change(item,'POST',undefined,true)}>Move to bag</button>}
    <button className="icon-button" aria-label={'Remove ' + item.name} disabled={busy} onClick={() => change(item,'DELETE')}><Trash2 size={18}/></button>
   </article>)}</div>
   {isCart && <aside className="panel summary"><Summary rows={rows}/><Link className="button" to="/checkout">Continue to checkout</Link></aside>}
  </div>}
 </>;
}

function Summary({ rows }) {
 return <><h2>Order summary</h2><ul className="summary-items">{rows.map(item => (
  <li key={item.id}><span>{item.name} × {item.quantity}</span><strong>{money(item.price * item.quantity)}</strong></li>
 ))}</ul><div className="summary-total"><span>Total</span><strong>{money(total(rows))}</strong></div></>;
}

export function Checkout() {
 const { user,cart,errors,loaded,refresh,request,clearCart } = useStore();
 const [error,setError] = useState('');
 const [busy,setBusy] = useState(false);
 const [pin,setPin] = useState(null);
 const key = useRef(null);
 const pendingKey = 'bloom-checkout-' + user.id;
 const navigate = useNavigate();

 async function submit(event) {
  event.preventDefault();
  const delivery = { ...Object.fromEntries(new FormData(event.currentTarget)),pin };
  key.current ||= sessionStorage.getItem(pendingKey) || crypto.randomUUID();
  sessionStorage.setItem(pendingKey,key.current);
  setError('');
  setBusy(true);
  try {
   const order = await request('/orders',{ method: 'POST',body: { delivery,requestKey: key.current,paymentMethod: 'Cash on Delivery' } });
   sessionStorage.removeItem(pendingKey);
   clearCart();
   navigate('/orders/' + order.id + '/confirmation',{ replace: true });
  } catch (failure) {
   if (failure.status >= 400 && failure.status < 500 && failure.status !== 401) {
    sessionStorage.removeItem(pendingKey);
    key.current = null;
   }
   if (failure.status === 409) refresh('cart');
   setError(failure.message);
  } finally { setBusy(false); }
 }
 const pending = sessionStorage.getItem(pendingKey);
 async function recover() {
  setBusy(true);
  setError('');
  try {
   const order = await request('/orders/checkout/' + encodeURIComponent(pending));
   sessionStorage.removeItem(pendingKey);
   navigate('/orders/' + order.id + '/confirmation',{ replace: true });
  } catch (failure) {
   if (failure.status === 404) sessionStorage.removeItem(pendingKey);
   setError(failure.message);
  } finally { setBusy(false); }
 }
 return <>
  <Heading title="Checkout" back="/cart"/>
  <Feedback loading={!loaded.cart} error={errors.cart} retry={() => refresh('cart')}/>
    {!cart.length && <Feedback error={error}/>}
  {loaded.cart && !errors.cart && (!cart.length ? (
   pending ? <div className="panel"><p>Check whether your previous checkout was received.</p><button className="button" disabled={busy} onClick={recover}>{busy ? 'Checking…' : 'Find my order'}</button></div>
    : <Empty title="Your bag is empty" shop/>
  ) : <div className="checkout-grid">
   <form className="form panel" onSubmit={submit}>
    <h2>Delivery details</h2>
    <DeliveryFields user={user} pin={pin} setPin={setPin}/>
    <fieldset><legend>Payment method</legend><label className="radio"><input type="radio" name="payment" defaultChecked required/> Cash on Delivery</label></fieldset>
    <Feedback error={error}/><button className="button" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
   </form>
   <aside className="panel summary"><Summary rows={cart}/></aside>
  </div>)}
 </>;
}

export const progressions = {
 Pending: ['Confirmed','Cancelled'],Confirmed: ['Shipped','Cancelled'],Shipped: ['Delivered'],Delivered: [],Cancelled: []
};

export function OrderList({ admin = false }) {
 const { request } = useStore();
 const load = useCallback(signal => request('/orders',{ signal }),[request]);
 const result = useLoad(load);
 return <><Heading title={admin ? 'Customer orders' : 'My orders'} back={admin ? '/admin' : '/'}/>
  <Feedback {...result}/>
  {result.data && !result.data.length && <Empty title="No orders yet" shop={!admin}/>}
  <div className="line-items">{result.data?.map(order => <Link className="panel order-row" key={order.id} to={(admin ? '/admin' : '') + '/orders/' + order.id}>
   <div><strong>Order #{order.id}</strong><span>{admin ? order.customer_name + ' · ' : ''}{order.created_at.slice(0,10)}</span></div>
   <span className="status">{order.status}</span><strong>{money(order.total_amount)}</strong>
  </Link>)}</div>
 </>;
}

export function Order({ admin = false,confirmation = false }) {
 const { id } = useParams();
 const { request,setNotice } = useStore();
 const load = useCallback(signal => request('/orders/' + id,{ signal }),[id,request]);
 const result = useLoad(load);
 const [busy,setBusy] = useState(false);
 const [downloading,setDownloading] = useState(false);
 const order = result.data;

 async function downloadInvoice() {
  setDownloading(true);
  try {
   const pdf = await request('/orders/' + order.id + '/invoice',{ responseType: 'pdf' });
   const url = URL.createObjectURL(pdf);
   const link = document.createElement('a');
   link.href = url;
   link.download = 'bloom-store-invoice-' + order.id + '.pdf';
   document.body.append(link);
   link.click();
   link.remove();
   setTimeout(() => URL.revokeObjectURL(url),1000);
  } catch (error) { setNotice({ error: true,message: error.message }); }
  finally { setDownloading(false); }
 }

 async function update(status) {
  if (!status || (status === 'Cancelled' && !window.confirm('Cancel this order and restore available inventory?'))) return;
  setBusy(true);
  try {
   result.setData(await request('/orders/' + id,{ method: 'PATCH',body: { status } }));
   setNotice({ message: 'Order status updated.' });
  } catch (error) { setNotice({ error: true,message: error.message }); }
  finally { setBusy(false); }
 }
 return <>
  <Heading title={confirmation ? 'Order placed' : 'Order #' + id} back={admin ? '/admin/orders' : '/orders'}>
   {order && <button className="button secondary" onClick={downloadInvoice} disabled={downloading}>
    <Download size={17}/>{downloading ? 'Preparing invoice…' : 'Download invoice'}
   </button>}
  </Heading>
  <Feedback {...result}/>
  {order && <div className="checkout-grid">
   <section className="panel order-detail">
    {confirmation && <p className="confirmation"><CheckCircle2 size={22}/> We received your order #{order.id}.</p>}
    <h2>Delivery details</h2><p>{order.customer_name}{admin && ' · ' + order.customer_email}</p>
    <address>{order.delivery_address}</address><p>{order.payment_method}</p>
    <p>Status <span className="status">{order.status}</span></p>
    {admin && progressions[order.status].length > 0 && <label>Update status<select disabled={busy} value="" onChange={event => update(event.target.value)}>
     <option value="">Choose a status</option>{progressions[order.status].map(status => <option key={status}>{status}</option>)}
    </select></label>}
    {confirmation && <Link className="button" to="/orders">View my orders</Link>}
   </section>
   <aside className="panel summary"><h2>Order summary</h2>
    <ul className="summary-items">{order.items.map(item => <li key={item.id}><span>{item.product_name} × {item.quantity}</span><strong>{money(item.unit_price * item.quantity)}</strong></li>)}</ul>
    <div className="summary-total"><span>Total</span><strong>{money(order.total_amount)}</strong></div>
   </aside>
  </div>}
 </>;
}
