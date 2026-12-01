import { createApp } from './app.js';
import { localSecret, port } from './config.js';
import { openDatabase } from './database/db.js';

let db;
try {
 if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be between 1 and 65535.');
 const secret = localSecret();
 db = openDatabase();
 const server = createApp(db,secret).listen(port,'127.0.0.1');
 server.once('listening',() => {
  console.log('Bloom Store API is listening on port ' + port + '.');
 });
 server.once('error',error => {
  console.error(error.code === 'EADDRINUSE'
   ? 'Backend port ' + port + ' is already in use. Stop the application using it, then run npm run dev again.'
   : 'The backend could not listen. ' + error.message);
  db.close();
  process.exitCode = 1;
 });
} catch (error) {
 console.error('Bloom Store could not start. ' + error.message);
 db?.close();
 process.exitCode = 1;
}
