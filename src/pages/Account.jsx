import { useState } from 'react';
import { Link,Navigate,useLocation,useNavigate } from 'react-router-dom';
import { useStore } from '../context/Store.jsx';
import { Feedback,Heading } from '../components/ui.jsx';

function PasswordField({ name = 'password',label = 'Password',existing = false }) {
 return <label>{label}<input name={name} type="password" autoComplete={existing ? 'current-password' : 'new-password'}
  required minLength={8} maxLength={72}/></label>;
}
function values(event) { return Object.fromEntries(new FormData(event.currentTarget)); }

export function Account({ register = false }) {
 const { user,signIn } = useStore();
 const navigate = useNavigate();
 const { state } = useLocation();
 const [error,setError] = useState('');
 const [busy,setBusy] = useState(false);
 const [role,setRole] = useState('customer');
 if (user) return <Navigate to={user.role === 'admin' ? '/admin' : state?.from || '/'} replace/>;

 async function submit(event) {
  event.preventDefault();
  const body = values(event);
  if (register && body.password !== body.confirmPassword) {
   setError('Passwords do not match.');
   return;
  }
  setBusy(true);
  setError('');
  try {
   const account = await signIn(register ? 'register' : 'login',body);
   navigate(account.role === 'admin' ? '/admin' : state?.from || '/', { replace: true });
  } catch (failure) { setError(failure.message); }
  finally { setBusy(false); }
 }
 return <div className="account-page panel">
  <img className="account-mark" src="/bloom.svg" alt=""/>
  <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
  <form className="form" onSubmit={submit}>
   {!register && <fieldset className="login-role" disabled={busy}>
    <legend>Sign in as</legend>
    <div className="form-pair">
     <label className="radio"><input type="radio" name="role" value="customer" checked={role === 'customer'} onChange={() => { setRole('customer'); setError(''); }}/> Customer</label>
     <label className="radio"><input type="radio" name="role" value="admin" checked={role === 'admin'} onChange={() => { setRole('admin'); setError(''); }}/> Admin</label>
    </div>
   </fieldset>}
   {register && <label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={100}/></label>}
   <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254}/></label>
   <PasswordField existing={!register}/>
   {register && <PasswordField name="confirmPassword" label="Confirm password"/>}
   <Feedback error={error}/>
   <button className="button" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
  </form>
  {(register || role === 'customer') && <p>{register ? 'Already registered? ' : 'New to Bloom Store? '}
   <Link state={state} to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create a customer account'}</Link></p>}
 </div>;
}

export function Profile() {
 const { user,request,setUser,saveToken,logout,setNotice } = useStore();
 const [profileError,setProfileError] = useState('');
 const [passwordError,setPasswordError] = useState('');
 const [busy,setBusy] = useState('');
 const navigate = useNavigate();

 async function update(event,password) {
  event.preventDefault();
  const form = event.currentTarget;
  const body = values(event);
  const setError = password ? setPasswordError : setProfileError;
  setError('');
  if (password && body.password !== body.confirmPassword) return setError('Passwords do not match.');
  setBusy(password ? 'password' : 'profile');
  try {
   const result = await request(password ? '/auth/password' : '/auth/me',{ method: password ? 'POST' : 'PATCH',body });
   if (password) {
    saveToken(result.token);
    form.reset();
   } else setUser(result);
   setNotice({ message: password ? 'Password changed.' : 'Profile saved.' });
  } catch (error) { setError(error.message); }
  finally { setBusy(''); }
 }
 return <>
  <Heading title="My profile"><button className="button secondary" disabled={Boolean(busy)} onClick={async () => {
   setBusy('logout');
   await logout();
   navigate('/');
  }}>{busy === 'logout' ? 'Signing out…' : 'Sign out'}</button></Heading>
  <div className="profile-grid">
   <section className="panel"><h2>Personal details</h2><p className="muted">Account role · {user.role === 'admin' ? 'Admin' : 'Customer'}</p>
    <form className="form" onSubmit={event => update(event,false)}>
     <label>Full name<input name="name" autoComplete="name" defaultValue={user.name} required minLength={2} maxLength={100}/></label>
     <label>Email address<input name="email" autoComplete="email" type="email" defaultValue={user.email} required maxLength={254}/></label>
     <label>Phone<input name="phone" autoComplete="tel" type="tel" defaultValue={user.phone} maxLength={25} pattern="\+?[0-9 \(\)\-]{7,25}"/></label>
     <label>Delivery address<textarea name="address" autoComplete="street-address" defaultValue={user.address} maxLength={500}/></label>
     <Feedback error={profileError}/><button className="button" disabled={Boolean(busy)}>{busy === 'profile' ? 'Saving…' : 'Save profile'}</button>
    </form>
   </section>
   <section className="panel"><h2>Change password</h2>
    <form className="form" onSubmit={event => update(event,true)}>
     <PasswordField name="currentPassword" label="Current password" existing/>
     <PasswordField label="New password"/><PasswordField name="confirmPassword" label="Confirm new password"/>
     <Feedback error={passwordError}/><button className="button" disabled={Boolean(busy)}>{busy === 'password' ? 'Updating…' : 'Update password'}</button>
    </form>
   </section>
  </div>
 </>;
}
