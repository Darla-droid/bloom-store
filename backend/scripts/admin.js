import '../config.js';
import { adminSettings,createAdmin } from '../accounts/admin.js';
import { openDatabase } from '../database/db.js';

let db;
try {
 const credentials = adminSettings(process.env);
 db = openDatabase();
 createAdmin(db,credentials);
 console.log('Admin account created. Sign in through Bloom Store.');
} catch (error) {
 console.error('Admin setup failed. ' + (error.status ? error.message : 'Check local configuration and database access.'));
 process.exitCode = 1;
} finally {
 db?.close();
}
