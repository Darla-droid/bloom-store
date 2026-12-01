export const samples = [
 ['Wireless Headphones','Electronics',1499,15,'headphones','Soft ear cushions and an adjustable headband for your everyday listening.'],
 ['Pastel Notebook','Stationery',199,25,'notebook','A soft-cover ruled notebook for ideas, lists and little reminders.'],
 ['Ceramic Coffee Mug','Lifestyle',349,20,'mug','A warm blush ceramic mug with a comfortable handle.'],
 ['Canvas Tote Bag','Lifestyle',399,15,'tote','A reusable cotton canvas tote with room for everyday essentials.'],
 ['Strawberry Lip Balm','Beauty',249,30,'balm','A strawberry-scented balm in a compact twist-up tube.'],
 ['Mechanical Keyboard','Electronics',2499,10,'keyboard','A compact mechanical keyboard with tactile switches and pastel keycaps.'],
 ['Lavender Scented Candle','Lifestyle',499,20,'candle','A softly scented lavender candle in a reusable glass jar.'],
 ['Minimalist Desk Lamp','Electronics',899,12,'lamp','An adjustable lamp that brings a warm glow to your workspace.'],
 ['Daily Planner','Stationery',299,25,'planner','An undated planner with room for priorities, notes and a daily schedule.']
];

export function seed(db) {
 if (db.prepare("SELECT key FROM metadata WHERE key = 'sample-products-v1'").get()) return;
 if (!db.prepare('SELECT id FROM products LIMIT 1').get()) {
  const insert = db.prepare('INSERT INTO products(name,category,price,stock,image,description) VALUES(?,?,?,?,?,?)');
  for (const [name,category,price,stock,image,description] of samples) {
   insert.run(name,category,price * 100,stock,'/products/' + image + '.svg',description);
  }
 }
 db.prepare("INSERT INTO metadata VALUES ('sample-products-v1')").run();
}
