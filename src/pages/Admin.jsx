import { useCallback,useState } from 'react';
import { Boxes,ClipboardList,Package,Plus,TriangleAlert,Wallet,Layers } from 'lucide-react';
import { Link,useNavigate,useParams } from 'react-router-dom';
import { useStore } from '../context/Store.jsx';
import { api,money } from '../services/api.js';
import { Empty,Feedback,FilterBar,Heading,ProductImage,useLoad } from '../components/ui.jsx';
import { useCatalogue } from './Shop.jsx';

export function Dashboard() {
 const { request } = useStore();
 const load = useCallback(signal => request('/stats',{ signal }),[request]);
 const result = useLoad(load);
 const data = result.data;
 const metrics = data && [
  [Package,'Products',data.products],[Layers,'Categories',data.categories],[Boxes,'Units in stock',data.stock],
  [Wallet,'Inventory value',money(data.value)],[TriangleAlert,'Low stock · 5 units or fewer',data.lowStock],
  [ClipboardList,'Orders',data.orders]
 ];
 return <>
  <Heading title="Admin dashboard"/>
  <div className="admin-links"><Link className="button" to="/admin/products">Manage products</Link><Link className="button secondary" to="/admin/orders">Manage orders</Link></div>
  <Feedback {...result}/>
  <div className="metrics">{metrics?.map(([Icon,label,value]) => (
   <article className="panel metric" key={label}><Icon size={21}/><strong>{value}</strong><span>{label}</span></article>
  ))}</div>
 </>;
}

export function Inventory() {
 const { request,setNotice } = useStore();
 const catalogue = useCatalogue();
 const [busy,setBusy] = useState(false);

 async function remove(item) {
  if (!window.confirm('Delete ' + item.name + '? This also removes it from customer bags and wishlists.')) return;
  setBusy(true);
  try {
   await request('/products/' + item.id,{ method: 'DELETE' });
   setNotice({ message: 'Product deleted.' });
   catalogue.retry();
  } catch (error) { setNotice({ error: true,message: error.message }); }
  finally { setBusy(false); }
 }

 return <>
  <Heading title="Inventory" back="/admin"><Link className="button" to="/admin/products/new"><Plus size={17}/> Add product</Link></Heading>
  <FilterBar {...catalogue}/><Feedback {...catalogue}/>
  {catalogue.data && !catalogue.data.items.length && <Empty title="No products found"/>}
  {!!catalogue.data?.items.length && <div className="table-wrap panel">
   <table><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
    <tbody>{catalogue.data.items.map(item => <tr key={item.id}>
     <td><Link className="table-product" to={'/products/' + item.id}><ProductImage item={item}/><span>{item.name}<small>#{item.id}</small></span></Link></td>
     <td>{item.category}</td><td>{money(item.price)}</td><td><span className={item.stock <= 5 ? 'unavailable' : ''}>{item.stock}</span></td>
     <td><div className="table-actions"><Link to={'/admin/products/' + item.id + '/edit'}>Edit</Link><button className="text-button danger" disabled={busy} onClick={() => remove(item)}>Delete</button></div></td>
    </tr>)}</tbody>
   </table>
  </div>}
 </>;
}

export function ProductEditor() {
 const { id } = useParams();
 const { request,setNotice } = useStore();
 const navigate = useNavigate();
 const load = useCallback(signal => id ? api('/products/' + id,{ signal }) : Promise.resolve({}),[id]);
 const result = useLoad(load);
 const [error,setError] = useState('');
 const [busy,setBusy] = useState(false);
 const item = result.data;

 async function submit(event) {
  event.preventDefault();
  const body = Object.fromEntries(new FormData(event.currentTarget));
  if (!/^\d+(?:\.\d{1,2})?$/.test(body.price)) return setError('Enter a price with up to two decimal places.');
  const [rupees,paise = ''] = body.price.split('.');
  body.price = Number(rupees) * 100 + Number(paise.padEnd(2,'0'));
  body.stock = Number(body.stock);
  setError('');
  setBusy(true);
  try {
   await request('/products' + (id ? '/' + id : ''),{ method: id ? 'PUT' : 'POST',body });
   setNotice({ message: id ? 'Product updated.' : 'Product added.' });
   navigate('/admin/products');
  } catch (failure) { setError(failure.message); }
  finally { setBusy(false); }
 }

 return <><Heading title={id ? 'Edit product' : 'Add product'} back="/admin/products"/><Feedback {...result}/>
  {item && <form className="panel form editor" onSubmit={submit}>
   {id && <p className="muted">Product #{id} · Added {item.created_at} UTC · Updated {item.updated_at} UTC</p>}
   <label>Product name<input name="name" minLength={2} maxLength={120} defaultValue={item.name} required/></label>
   <label>Description<textarea name="description" minLength={5} maxLength={1500} defaultValue={item.description} required/></label>
   <label>Category<input name="category" minLength={2} maxLength={80} defaultValue={item.category} required/></label>
   <div className="form-pair">
    <label>Price (INR)<input name="price" type="number" min=".01" max="1000000" step=".01" defaultValue={item.price == null ? '' : item.price / 100} required/></label>
    <label>Available stock<input name="stock" type="number" min="0" max="1000000" step="1" defaultValue={item.stock ?? 0} required/></label>
   </div>
   <label>Local image path<input name="image" placeholder="/products/mug.svg" defaultValue={item.image} maxLength={200}/></label>
   <small className="muted">Choose a bundled image or add one to public/products and enter its local path.</small>
   <Feedback error={error}/><button className="button" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button>
  </form>}
 </>;
}
