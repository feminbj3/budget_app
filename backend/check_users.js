const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database/finance.db');

console.log('Checking users table...');

db.all('SELECT id, username, email FROM users', [], (err, rows) => {
  if (err) {
    console.error('Error:', err.message);
  } else {
    console.log('Users in database:');
    if (rows.length === 0) {
      console.log('No users found.');
    } else {
      rows.forEach(user => {
        console.log(`ID: ${user.id}, Username: ${user.username}, Email: ${user.email}`);
      });
    }
  }
  db.close();
}); 