export class HttpError extends Error {
 constructor(status, message) {
  super(message);
  this.status = status;
 }
}

export function check(condition, message, status = 400) {
 if (!condition) throw new HttpError(status, message);
}

export function field(input, label, min, max) {
 const value = typeof input === 'string' ? input.trim() : '';
 check(value.length >= min && value.length <= max,
  min ? label + ' must be ' + min + '–' + max + ' characters.' : label + ' must be at most ' + max + ' characters.');
 return value;
}

export function emailAddress(input) {
 const email = field(input, 'Email', 5, 254).toLowerCase();
 check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Enter a valid email address.');
 return email;
}

export function passwordValue(input) {
 check(typeof input === 'string' && input.length >= 8 && Buffer.byteLength(input) <= 72,
  'Password must have at least 8 characters and at most 72 UTF-8 bytes.');
 return input;
}

export function integer(input, label, min = 1, max = 1_000_000) {
 const value = typeof input === 'string' && /^\d+$/.test(input) ? Number(input) : input;
 check(Number.isSafeInteger(value) && value >= min && value <= max, 'Enter a valid ' + label + '.');
 return value;
}
