import { Heart, ShoppingBag, UserRound, LayoutDashboard } from 'lucide-react';
import { Link,NavLink,Outlet } from 'react-router-dom';
import { useStore } from '../context/Store.jsx';

export default function Layout() {
 const { user,cart,wishlist,notice } = useStore();
 const admin = user?.role === 'admin';
 return <>
  <header className="site-header">
   <div className="shell navigation">
    <Link to="/" className="brand"><img src="/bloom.svg" alt=""/><span>Bloom Store</span></Link>
    <nav aria-label="Main navigation">
     <NavLink to="/" end>Shop</NavLink>
     {admin && <NavLink to="/admin"><LayoutDashboard size={18}/> Admin</NavLink>}
     {user?.role === 'customer' && <NavLink to="/orders">Orders</NavLink>}
    </nav>
    <nav className="utilities" aria-label="Account and shopping">
     {!admin && <>
      <NavLink to="/wishlist" aria-label={'Wishlist, ' + wishlist.length + ' items'}><Heart size={20}/><span className="counter">{wishlist.length}</span></NavLink>
      <NavLink to="/cart" aria-label={'Cart, ' + cart.reduce((n,item) => n + item.quantity,0) + ' items'}><ShoppingBag size={20}/><span className="counter">{cart.reduce((n,item) => n + item.quantity,0)}</span></NavLink>
     </>}
     <NavLink to={user ? '/profile' : '/login'} className="account" aria-label={user ? 'My profile' : 'Sign in'}><UserRound size={19}/><span>{user ? 'Profile' : 'Sign in'}</span></NavLink>
    </nav>
   </div>
  </header>
  <main className="shell main"><Outlet/></main>
  <footer className="site-footer"><div className="shell footer-inner"><Link to="/" className="brand"><img src="/bloom.svg" alt=""/>Bloom Store</Link><span>College e-commerce demo · Cash on Delivery</span></div></footer>
  {notice && <div className={'toast ' + (notice.error ? 'toast-error' : '')} role={notice.error ? 'alert' : 'status'}>{notice.message}</div>}
 </>;
}
