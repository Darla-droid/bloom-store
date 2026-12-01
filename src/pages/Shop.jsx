import { useCallback,useState } from 'react';
import { ArrowDown,ArrowUpRight,Heart,ShoppingBag } from 'lucide-react';
import { Link,useLocation,useNavigate,useParams } from 'react-router-dom';
import { useStore } from '../context/Store.jsx';
import { api,money } from '../services/api.js';
import { Empty,Feedback,FilterBar,Heading,ProductImage,useLoad } from '../components/ui.jsx';

export function useCatalogue() {
 const [filters,setFilters] = useState({ search: '',category: '',sort: '' });
 const load = useCallback(signal => api('/products?' + new URLSearchParams(filters),{ signal }),[filters]);
 const result = useLoad(load);
 const [knownCategories,setKnownCategories] = useState([]);
 const currentCategories = result.data?.categories;
 if (currentCategories && currentCategories !== knownCategories) setKnownCategories(currentCategories);
 return { ...result,filters,setFilters,categories: knownCategories };
}

function Actions({ item,detail = false }) {
 const { user,wishlist,changeCollection,setNotice } = useStore();
 const navigate = useNavigate();
 const location = useLocation();
 const [busy,setBusy] = useState(false);
 const saved = wishlist.some(row => row.id === item.id);
 if (user?.role === 'admin') return detail ? <Link className="button" to={'/admin/products/' + item.id + '/edit'}>Edit product</Link> : null;

 async function act(key,method) {
  if (!user) return navigate('/login',{ state: { from: location.pathname } });
  setBusy(true);
  try {
   await changeCollection('/' + key + '/' + item.id,method);
   setNotice({ message: key === 'cart' ? 'Added to your bag.' : saved ? 'Removed from your wishlist.' : 'Saved to your wishlist.' });
  } catch (error) { setNotice({ error: true,message: error.message }); }
  finally { setBusy(false); }
 }

 return <div className={'product-actions ' + (detail ? 'detail-actions' : '')}>
  <button className={detail ? 'button' : 'bag-button'} disabled={busy || !item.stock} onClick={() => act('cart','POST')}>
   <ShoppingBag size={16}/>{item.stock ? 'Add to bag' : 'Out of stock'}
  </button>
  <button className={'heart-button ' + (saved ? 'saved' : '')} aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
   aria-pressed={saved} disabled={busy} onClick={() => act('wishlist',saved ? 'DELETE' : 'PUT')}><Heart size={20} fill={saved ? 'currentColor' : 'none'}/></button>
 </div>;
}

export default function Shop() {
 const catalogue = useCatalogue();
 const { data,filters,setFilters,categories } = catalogue;
 const categoryLabels = ['',...categories];
 return <>
  <section className="hero">
   <div className="hero-copy">
    <h1>Little things.<br/><em>Lovely days.</em></h1>
    <p>Everyday essentials for your desk, your home, and everything in between.</p>
    <a className="button" href="#collection">Explore the collection <ArrowDown size={16}/></a>
   </div>
   <img className="hero-art" src="/hero.svg" alt="Illustrated pastel notebook, ceramic mug and lavender candle"/>
  </section>
  <section className="collection" id="collection" aria-labelledby="collection-heading">
   <div className="collection-heading"><h2 id="collection-heading">Shop the collection</h2>
    {data && <span>{data.items.length} {data.items.length === 1 ? 'product' : 'products'}</span>}</div>
   <div className="category-tabs" aria-label="Product categories">
    {categoryLabels.map(category => <button key={category} className={filters.category === category ? 'active' : ''}
     onClick={() => setFilters({ ...filters,category })}>{category || 'All products'}</button>)}
   </div>
   <FilterBar filters={filters} setFilters={setFilters} categories={categories}/>
   <Feedback {...catalogue}/>
   {data && !data.items.length && <Empty title="No matching products"><p>Try another search or category.</p></Empty>}
   <div className="product-grid">{data?.items.map(item => <article className="product-card" key={item.id}>
    <Link className="product-art" to={'/products/' + item.id}><ProductImage item={item} loading="lazy"/><span><ArrowUpRight size={16}/></span></Link>
    <div className="product-copy"><p className="category">{item.category}</p>
     <div className="product-title"><Link to={'/products/' + item.id}>{item.name}</Link><strong>{money(item.price)}</strong></div>
     <Actions item={item}/>
    </div>
   </article>)}</div>
  </section>
 </>;
}

export function Product() {
 const { id } = useParams();
 const load = useCallback(signal => api('/products/' + id,{ signal }),[id]);
 const result = useLoad(load);
 const item = result.data;
 return <><Heading title={item?.name || 'Product details'} back="/"/><Feedback {...result}/>
  {item && <div className="detail"><ProductImage item={item}/>
   <div><p className="category">{item.category}</p><p className="detail-price">{money(item.price)}</p>
    <p>{item.description}</p><p className={'stock ' + (item.stock ? '' : 'unavailable')}>{item.stock ? item.stock + ' in stock' : 'Out of stock'}</p>
    <Actions item={item} detail/>
   </div>
  </div>}
 </>;
}
