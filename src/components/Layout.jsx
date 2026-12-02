import { ClipboardList, Heart, LayoutDashboard, Package, ShoppingBag, Store, UserRound } from 'lucide-react';
import { Link,NavLink,Outlet } from 'react-router-dom';
import { useStore } from '../context/Store.jsx';

export default function Layout() {
 const { user,cart,wishlist,notice } = useStore();
 const admin = user?.role === 'admin';
 const quantity = cart.reduce((sum,item) => sum + item.quantity,0);
 return <>
  <header className="site-header">
   <div className="shell navigation">
    <Link to={admin ? '/admin' : '/'} className="brand sidebar-brand" aria-label="Bloom Store"><img src="/bloom.svg" alt=""/><span>Bloom Store</span></Link>
    <nav className="primary-nav" aria-label={admin ? 'Admin navigation' : 'Shop navigation'}>
     {admin ? <>
      <NavLink to="/admin" end title="Dashboard"><LayoutDashboard size={19}/><span className="nav-label">Dashboard</span></NavLink>
      <NavLink to="/admin/products" title="Products"><Package size={19}/><span className="nav-label">Products</span></NavLink>
      <NavLink to="/admin/orders" title="Customer Orders"><ClipboardList size={19}/><span className="nav-label">Customer Orders</span></NavLink>
      <NavLink to="/" end title="Shop"><Store size={19}/><span className="nav-label">Shop</span></NavLink>
     </> : <>
      <NavLink to="/" end title="Shop"><Store size={19}/><span className="nav-label">Shop</span></NavLink>
      <NavLink to="/wishlist" title="Wishlist" aria-label={'Wishlist, ' + wishlist.length + ' items'}><Heart size={19}/><span className="nav-label">Wishlist</span><span className="counter">{wishlist.length}</span></NavLink>
      <NavLink to="/cart" title="Cart" aria-label={'Cart, ' + quantity + ' items'}><ShoppingBag size={19}/><span className="nav-label">Cart</span><span className="counter">{quantity}</span></NavLink>
      {user?.role === 'customer' && <NavLink to="/orders" title="My Orders"><ClipboardList size={19}/><span className="nav-label">My Orders</span></NavLink>}
     </>}
    </nav>
    <nav className="utilities" aria-label="Account">
     <NavLink to={user ? '/profile' : '/login'} className="account" title={user ? 'My profile' : 'Sign in'} aria-label={user ? 'My profile' : 'Sign in'}><UserRound size={19}/><span className="nav-label">{user ? 'Profile' : 'Sign in'}</span></NavLink>
    </nav>
   </div>
  </header>
  <div className="site-body">
   <main className="shell main"><Outlet/></main>
   <footer className="site-footer"><div className="shell footer-inner"><Link to="/" className="brand"><img src="/bloom.svg" alt=""/>Bloom Store</Link><span>College e-commerce demo · Cash on Delivery</span></div></footer>
  </div>
  {notice && <div className={'toast ' + (notice.error ? 'toast-error' : '')} role={notice.error ? 'alert' : 'status'}>{notice.message}</div>}
 </>;
}
