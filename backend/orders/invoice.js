import PDFDocument from 'pdfkit';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', currencyDisplay: 'code' });
const money = paise => currency.format(paise / 100).replace(/\u00a0/g,' ');
const date = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium',timeZone: 'Asia/Kolkata' });

export function invoicePdf(order) {
 const pdf = new PDFDocument({ size: 'A4',margin: 48,info: { Title: 'Bloom Store Invoice #' + order.id } });
 const chunks = [];
 const result = new Promise((resolve,reject) => {
  pdf.on('data',chunk => chunks.push(chunk));
  pdf.once('end',() => resolve(Buffer.concat(chunks)));
  pdf.once('error',reject);
 });
 const left = 48;
 const right = pdf.page.width - 48;
 const rose = '#80445e';
 const ink = '#332631';
 const columns = [
  { x: left + 9,width: right - left - 266,align: 'left' },
  { x: right - 245,width: 94,align: 'right' },
  { x: right - 145,width: 42,align: 'right' },
  { x: right - 97,width: 88,align: 'right' }
 ];
 const bottom = () => pdf.page.height - pdf.page.margins.bottom;

 function tableRow(values,header = false) {
  pdf.font(header ? 'Helvetica-Bold' : 'Helvetica').fontSize(10);
  const height = Math.max(...values.map((value,i) => pdf.heightOfString(value,{ width: columns[i].width }))) + 16;
  if (pdf.y + height > bottom()) {
   pdf.addPage();
   if (!header) tableHeader();
  }
  const y = pdf.y;
  if (header) pdf.rect(left,y,right - left,height).fill('#f3e4ec');
  pdf.font(header ? 'Helvetica-Bold' : 'Helvetica').fontSize(10).fillColor(ink);
  values.forEach((value,i) => {
   const { x,width,align } = columns[i];
   pdf.text(value,x,y + 8,{ width,align });
  });
  pdf.moveTo(left,y + height).lineTo(right,y + height).strokeColor('#ebdfe5').stroke();
  pdf.x = left;
  pdf.y = y + height;
 }

 function tableHeader() {
  tableRow(['Product','Unit price','Qty','Amount'],true);
 }

 pdf.fillColor(rose).font('Helvetica-Bold').fontSize(12).text('BLOOM STORE');
 pdf.moveDown(.5).fillColor(ink).fontSize(30).text('Invoice #' + order.id);
 const orderDate = new Date(order.created_at.replace(' ','T') + 'Z');
 pdf.moveDown(.4).font('Helvetica').fontSize(11).text('Order placed ' + date.format(orderDate));
 pdf.text('Payment method: ' + order.payment_method);
 pdf.text('Order status: ' + order.status);
 pdf.moveDown();
 pdf.font('Helvetica-Bold').text('Delivery details');
 pdf.font('Helvetica').text(order.delivery_address);
 pdf.moveDown();
 tableHeader();
 for (const item of order.items) {
  tableRow([item.product_name,money(item.unit_price),String(item.quantity),money(item.unit_price * item.quantity)]);
 }
 if (pdf.y + 42 > bottom()) pdf.addPage();
 pdf.moveDown(.8).font('Helvetica-Bold').fontSize(13).fillColor(rose)
  .text('Order total   ' + money(order.total_amount),left,pdf.y,{ width: right - left,align: 'right' });
 pdf.moveDown().font('Helvetica').fontSize(9).fillColor('#705e69')
  .text('Demo invoice. Cash on Delivery is simulated.');
 pdf.end();
 return result;
}
