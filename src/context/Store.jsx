import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';

const Context = createContext(null);
const tokenKey = 'bloom-session';

export function useStore() { return useContext(Context); }

export function Store({ children }) {
 const [token,setToken] = useState(() => localStorage.getItem(tokenKey));
 const [user,setUser] = useState(null);
 const [ready,setReady] = useState(false);
 const [sessionError,setSessionError] = useState('');
 const [cart,setCart] = useState([]);
 const [wishlist,setWishlist] = useState([]);
 const [errors,setErrors] = useState({});
 const [loaded,setLoaded] = useState({});
 const collectionQueue = useRef(Promise.resolve());
 const [notice,setNotice] = useState(null);
 const tokenRef = useRef(token);

 const saveToken = useCallback(next => {
  tokenRef.current = next;
  if (next) localStorage.setItem(tokenKey,next);
  else localStorage.removeItem(tokenKey);
  setToken(next);
 },[]);
 const reset = useCallback(() => {
  saveToken(null);
  setUser(null);
  setCart([]);
  setWishlist([]);
  setErrors({});
  setLoaded({});
 },[saveToken]);

 const request = useCallback(async (path,options) => {
  const current = tokenRef.current;
  try { return await api(path,{ ...options, token: current }); }
  catch (error) {
   if (error.status === 401 && current && tokenRef.current === current) reset();
   throw error;
  }
 },[reset]);

 const restore = useCallback(async () => {
  const current = tokenRef.current;
  setSessionError('');
  try {
   if (current) {
    const profile = await request('/auth/me');
    if (tokenRef.current === current) setUser(profile);
   }
  } catch (error) {
   if (error.status !== 401 && tokenRef.current === current) setSessionError(error.message);
  } finally { setReady(true); }
 },[request]);

 const enqueue = useCallback(task => {
  const current = tokenRef.current;
  const result = collectionQueue.current.then(() => {
   if (current === tokenRef.current) return task(current);
  });
  collectionQueue.current = result.catch(() => {});
  return result;
 },[]);

 const refresh = useCallback(key => enqueue(async current => {
  try {
   const data = await request('/' + key);
   if (current !== tokenRef.current) return;
   (key === 'cart' ? setCart : setWishlist)(data);
   setErrors(previous => ({ ...previous, [key]: '' }));
  } catch (error) {
   if (current === tokenRef.current) setErrors(previous => ({ ...previous, [key]: error.message }));
  } finally {
   if (current === tokenRef.current) setLoaded(previous => ({ ...previous,[key]: true }));
  }
 }),[enqueue,request]);
 useEffect(() => { restore(); },[restore]);
 useEffect(() => {
  if (user?.role === 'customer') {
   refresh('cart');
   refresh('wishlist');
  }
 },[user?.id,user?.role,refresh]);
 useEffect(() => {
  if (!notice) return;
  const timer = setTimeout(() => setNotice(null),3800);
  return () => clearTimeout(timer);
 },[notice]);

 async function signIn(mode,body) {
  const result = await api('/auth/' + mode,{ method: 'POST', body });
  saveToken(result.token);
  setUser(result.user);
  setSessionError('');
  setReady(true);
  return result.user;
 }

 async function logout() {
  try { await request('/auth/logout',{ method: 'POST' }); }
  catch { /* The local session can still be cleared if the server is offline. */ }
  finally { reset(); setSessionError(''); }
 }

 function changeCollection(path,method,body) {
  return enqueue(async current => {
   const result = await request(path,{ method,body });
   if (current !== tokenRef.current) return;
   if (path.endsWith('/move')) {
    setCart(result.cart);
    setWishlist(result.wishlist);
    setErrors({});
    setLoaded({ cart: true,wishlist: true });
   } else {
    const key = path.split('/')[1];
    (key === 'cart' ? setCart : setWishlist)(result);
    setErrors(previous => ({ ...previous,[key]: '' }));
    setLoaded(previous => ({ ...previous,[key]: true }));
   }
  });
 }

 return <Context.Provider value={{ token,user,ready,sessionError,restore,request,signIn,logout,setUser,saveToken,
  cart,wishlist,errors,loaded,refresh,changeCollection,clearCart: () => setCart([]),notice,setNotice }}>{children}</Context.Provider>;
}
