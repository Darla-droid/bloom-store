import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { Feedback } from './ui.jsx';

export default function DeliveryFields({ user,pin,setPin }) {
 const [locating,setLocating] = useState(false);
 const [error,setError] = useState('');
 const map = pin && 'https://www.openstreetmap.org/?mlat=' + pin.lat + '&mlon=' + pin.lon + '#map=17/' + pin.lat + '/' + pin.lon;

 function locate() {
  if (!navigator.geolocation) {
   setError('Location is unavailable in this browser. You can still enter the address manually.');
   return;
  }
  setError('');
  setLocating(true);
  navigator.geolocation.getCurrentPosition(({ coords }) => {
   setPin({ lat: Number(coords.latitude.toFixed(6)),lon: Number(coords.longitude.toFixed(6)) });
   setLocating(false);
  }, () => {
   setError('Could not get your location. Check browser location permissions or enter the address manually.');
   setLocating(false);
  }, { timeout: 10000 });
 }

 return <>
  <fieldset className="delivery-fields">
   <legend>Contact</legend>
   <div className="form-pair">
    <label>Recipient name<input name="recipient" autoComplete="shipping name" defaultValue={user.name} minLength={2} maxLength={100} required/></label>
    <label>Phone number<input name="phone" type="tel" autoComplete="shipping tel" defaultValue={user.phone} minLength={7} maxLength={25} required/></label>
   </div>
  </fieldset>
  <fieldset className="delivery-fields">
   <legend>Shipping address</legend>
   <label>House or flat, building, and street<textarea name="street" autoComplete="shipping street-address" defaultValue={user.address} minLength={5} maxLength={300} required/></label>
   <label>Landmark (optional)<input name="landmark" maxLength={100}/></label>
   <div className="form-pair">
    <label>City<input name="city" autoComplete="shipping address-level2" minLength={2} maxLength={80} required/></label>
    <label>State or province<input name="state" autoComplete="shipping address-level1" minLength={2} maxLength={80} required/></label>
    <label>Country<input name="country" autoComplete="shipping country-name" defaultValue="India" minLength={2} maxLength={80} required/></label>
    <label>PIN / postal code<input name="postal" autoComplete="shipping postal-code" minLength={3} maxLength={12} required/></label>
   </div>
  </fieldset>
  <fieldset className="delivery-fields">
   <legend>Map location (optional)</legend>
   <p className="muted">Use this when you’re at the delivery address. Your pin is saved with the order.</p>
   <div className="map-actions">
    <button type="button" className="button secondary" onClick={locate} disabled={locating}><MapPin size={16}/>{locating ? 'Finding location…' : 'Locate on map'}</button>
    {pin && <>
     <a href={map} target="_blank" rel="noreferrer">View pin on OpenStreetMap ↗</a>
     <button type="button" className="text-button" onClick={() => setPin(null)}>Remove pin</button>
    </>}
   </div>
   {pin && <p className="muted" role="status">Pin added · {pin.lat}, {pin.lon}</p>}
   <Feedback error={error}/>
  </fieldset>
 </>;
}
