const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database/finance.db');

console.log('Creating users table...');

db.run(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`, function(err) {
  if (err) {
    console.error('Error creating users table:', err.message);
  } else {
    console.log('Users table created successfully!');
    
    // Check if table was created
    db.all("PRAGMA table_info(users)", [], (err2, rows) => {
      if (err2) {
        console.error('Error checking table structure:', err2.message);
      } else {
        console.log('\nUsers table structure:');
        rows.forEach(column => {
          console.log(`Column: ${column.name}, Type: ${column.type}, NotNull: ${column.notnull}`);
        });
      }
      db.close();
    });
  }
}); 