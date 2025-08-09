const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database/finance.db');

console.log('Clearing users table...');

// Drop the existing users table
db.run('DROP TABLE IF EXISTS users', function(err) {
  if (err) {
    console.error('Error dropping users table:', err.message);
  } else {
    console.log('Users table dropped successfully!');
    
    // Recreate the users table
    db.run(`
      CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, function(err2) {
      if (err2) {
        console.error('Error creating users table:', err2.message);
      } else {
        console.log('Users table recreated successfully!');
        
        // Verify the table is empty
        db.all('SELECT COUNT(*) as count FROM users', [], (err3, rows) => {
          if (err3) {
            console.error('Error checking table:', err3.message);
          } else {
            console.log(`Users table now contains ${rows[0].count} users.`);
          }
          db.close();
        });
      }
    });
  }
}); 