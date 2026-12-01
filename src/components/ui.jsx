import { useEffect,useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, PackageOpen } from 'lucide-react';

export function useLoad(load) {
 const [state,setState] = useState({ data: null, loading: true,error: '' });
 const [attempt,setAttempt] = useState(0);
 useEffect(() => {
  const controller = new AbortController();
  setState({ data: null, loading: true,error: '' });
  load(controller.signal).then(data => {
   if (!controller.signal.aborted) setState({ data,loading: false,error: '' });
  }).catch(error => {
   if (!controller.signal.aborted) setState({ data: null,loading: false,error: error.message });
  });
  return () => controller.abort();
 },[load,attempt]);
 return { ...state,retry: () => setAttempt(n => n + 1),setData: data => setState({ data,loading: false,error: '' }) };
}

export function Feedback({ loading,error,retry }) {
 if (loading) return <p className="feedback" role="status"><span className="spinner" /> Loading…</p>;
 if (!error) return null;
 return <div className="feedback error" role="alert"><AlertCircle size={18}/><span>{error}</span>
  {retry && <button className="text-button" onClick={retry}>Retry</button>}</div>;
}

export function Empty({ title,children,shop }) {
 return <div className="empty"><PackageOpen size={32}/><h2>{title}</h2>{children}{shop && <Link className="button" to="/">Browse products</Link>}</div>;
}

export function Heading({ title,children,back }) {
 return <header className="page-heading">
  {back && <Link className="back-link" to={back}><ArrowLeft size={16}/> Back</Link>}
  <div className="heading-row"><h1>{title}</h1>{children}</div>
 </header>;
}
export function ProductImage({ item,...props }) {
 return <img {...props} src={item.image} alt={item.name} onError={event => {
  if (!event.currentTarget.src.endsWith('/bloom.svg')) event.currentTarget.src = '/bloom.svg';
 }}/>;
}
export function FilterBar({ filters,setFilters,categories }) {
 return <div className="filters">
  <input aria-label="Search products" placeholder="Search products…" maxLength={100} value={filters.search}
   onChange={event => setFilters({ ...filters,search: event.target.value })}/>
  <select aria-label="Filter by category" value={filters.category} onChange={event => setFilters({ ...filters,category: event.target.value })}>
   <option value="">All categories</option>{categories.map(value => <option key={value}>{value}</option>)}
  </select>
  <select aria-label="Sort products" value={filters.sort} onChange={event => setFilters({ ...filters,sort: event.target.value })}>
   <option value="">Featured</option><option value="low">Price low to high</option><option value="high">Price high to low</option>
   <option value="newest">Newest first</option>
  </select>
 </div>;
}
