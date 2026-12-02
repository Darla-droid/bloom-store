import '../config.js';
import { adminSettings,setOnlyAdmin } from '../accounts/admin.js';
import { openDatabase } from '../database/db.js';

let db;
try {
 const credentials = adminSettings(process.env);
 db = openDatabase();
 setOnlyAdmin(db,credentials);
 console.log('Local admin updated. Choose Admin on the Bloom Store login page.');
} catch (error) {
 console.error('Admin setup failed. ' + (error.status ? error.message : 'Check local configuration and database access.'));
 process.exitCode = 1;
} finally {
 db?.close();
}
