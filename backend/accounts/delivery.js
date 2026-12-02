import { check,field } from '../validation.js';

export function deliveryAddress(body = {}) {
 if (body.delivery === undefined) return field(body.address,'Delivery address',10,500);
 const details = body.delivery;
 check(details && typeof details === 'object', 'Enter delivery details.');
 const recipient = field(details.recipient,'Recipient name',2,100);
 const phone = field(details.phone,'Phone',7,25);
 check(/^\+?[\d ()-]+$/.test(phone) && phone.replace(/\D/g,'').length >= 7,'Enter a valid phone number.');
 const street = field(details.street,'Street address',5,300);
 const landmark = field(details.landmark,'Landmark',0,100);
 const city = field(details.city,'City',2,80);
 const state = field(details.state,'State',2,80);
 const country = field(details.country,'Country',2,80);
 const postal = field(details.postal,'Postal code',3,12);
 const india = /^(india|in)$/i.test(country);
 check(india ? /^[1-9]\d{5}$/.test(postal) : /^[a-z0-9][a-z0-9 -]*$/i.test(postal),
  india ? 'Enter a valid six-digit Indian PIN code.' : 'Enter a valid postal code.');
 let pin = '';
 if (details.pin != null) {
  const { lat,lon } = details.pin;
  check(Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lon) && Math.abs(lon) <= 180,'Invalid map location.');
  pin = 'Map pin: ' + lat.toFixed(6) + ', ' + lon.toFixed(6);
 }
 return [recipient,phone,street,landmark && 'Landmark: ' + landmark,city + ', ' + state + ' ' + postal,country,pin]
  .filter(Boolean).join('\n');
}
