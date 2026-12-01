import { BrowserRouter,Navigate,Outlet,Route,Routes,useLocation } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { Empty,Feedback } from './components/ui.jsx';
import { Store,useStore } from './context/Store.jsx';
import { Account,Profile } from './pages/Account.jsx';
import { Dashboard,Inventory,ProductEditor } from './pages/Admin.jsx';
import { Checkout,Collection,Order,OrderList } from './pages/Customer.jsx';
import Shop,{ Product } from './pages/Shop.jsx';

function Protected({ role,guest = false }) {
 const { user,ready,sessionError,restore } = useStore();
 const location = useLocation();
 if (!ready || sessionError) return <Feedback loading={!ready} error={sessionError} retry={restore}/>;
 if (guest) return <Outlet/>;
 if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace/>;
 if (role && role !== user.role) return <Navigate to={user.role === 'admin' ? '/admin' : '/'} replace/>;
 return <Outlet/>;
}

export default function App() {
 return <Store><BrowserRouter><Routes><Route element={<Layout/>}>
  <Route index element={<Shop/>}/>
  <Route path="products/:id" element={<Product/>}/>
  <Route element={<Protected guest/>}>
   <Route path="login" element={<Account key="login"/>}/>
   <Route path="register" element={<Account key="register" register/>}/>
  </Route>
  <Route element={<Protected/>}><Route path="profile" element={<Profile/>}/></Route>
  <Route element={<Protected role="customer"/>}>
   <Route path="wishlist" element={<Collection key="wishlist" type="wishlist"/>}/>
   <Route path="cart" element={<Collection key="cart" type="cart"/>}/>
   <Route path="checkout" element={<Checkout/>}/>
   <Route path="orders" element={<OrderList/>}/>
   <Route path="orders/:id" element={<Order/>}/>
   <Route path="orders/:id/confirmation" element={<Order confirmation/>}/>
  </Route>
  <Route path="admin" element={<Protected role="admin"/>}>
   <Route index element={<Dashboard/>}/>
   <Route path="products" element={<Inventory/>}/>
   <Route path="products/new" element={<ProductEditor key="new"/>}/>
   <Route path="products/:id/edit" element={<ProductEditor key="edit"/>}/>
   <Route path="orders" element={<OrderList admin/>}/>
   <Route path="orders/:id" element={<Order admin/>}/>
  </Route>
  <Route path="*" element={<Empty title="Page not found" shop/>}/>
 </Route></Routes></BrowserRouter></Store>;
}
