export async function api(path, { token, method = 'GET', body, signal, responseType } = {}) {
 let response;
 try {
  response = await fetch('/api' + path, {
   method, signal, headers: {
    ...(token ? { Authorization: 'Bearer ' + token } : {}),
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {})
   }, body: body === undefined ? undefined : JSON.stringify(body)
  });
 } catch (error) {
  if (error.name === 'AbortError') throw error;
  throw new Error('Could not reach Bloom Store. Check that npm run dev is running and retry.');
 }
 if (response.status === 204) return;
 if (response.ok && responseType === 'pdf' && response.headers.get('content-type')?.startsWith('application/pdf')) {
  return response.blob();
 }
 const data = await response.json().catch(() => null);
 if (!response.ok || !data) {
  const error = new Error(data?.error || 'The server is unavailable. Please retry.');
  error.status = response.status;
  throw error;
 }
 return data;
}
export const money = paise => new Intl.NumberFormat('en-IN', {
 style: 'currency', currency: 'INR', minimumFractionDigits: paise % 100 ? 2 : 0
}).format(paise / 100);
export const total = rows => rows.reduce((sum,item) => sum + item.price * item.quantity,0);
