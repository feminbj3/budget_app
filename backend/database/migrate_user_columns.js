const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'finance.db');
const db = new sqlite3.Database(dbPath);

function ensureColumn(table, column, type, callback) {
  db.all(`PRAGMA table_info(${table})`, [], (err, rows) => {
    if (err) return callback(err);
    const hasColumn = rows.some(r => r.name === column);
    if (hasColumn) return callback();
    db.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`, [], callback);
  });
}

function run() {
  db.serialize(() => {
    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON');

    const tasks = [
      cb => ensureColumn('assets', 'user_id', 'INTEGER', cb),
      cb => ensureColumn('categories', 'user_id', 'INTEGER', cb),
      cb => ensureColumn('budgets', 'user_id', 'INTEGER', cb),
      cb => ensureColumn('expenses', 'user_id', 'INTEGER', cb),
      cb => ensureColumn('income', 'user_id', 'INTEGER', cb)
    ];

    let index = 0;
    function next(err) {
      if (err) {
        console.error('Migration error:', err.message);
        db.close();
        process.exit(1);
        return;
      }
      if (index >= tasks.length) {
        console.log('Migration complete.');
        db.close();
        return;
      }
      const task = tasks[index++];
      task(next);
    }
    next();
  });
}

run();


