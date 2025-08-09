const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database/finance.db');

console.log('Checking users table structure...');

db.all("PRAGMA table_info(users)", [], (err, rows) => {
  if (err) {
    console.error('Error:', err.message);
  } else {
    console.log('Users table structure:');
    rows.forEach(column => {
      console.log(`Column: ${column.name}, Type: ${column.type}, NotNull: ${column.notnull}, Default: ${column.dflt_value}`);
    });
  }
  
  // Also check if table exists
  db.all("SELECT name FROM sqlite_master WHERE type='table' AND name='users'", [], (err2, tables) => {
    if (err2) {
      console.error('Error checking tables:', err2.message);
    } else {
      console.log('\nTables in database:');
      db.all("SELECT name FROM sqlite_master WHERE type='table'", [], (err3, allTables) => {
        if (err3) {
          console.error('Error:', err3.message);
        } else {
          allTables.forEach(table => {
            console.log(`- ${table.name}`);
          });
        }
        db.close();
      });
    }
  });
}); 