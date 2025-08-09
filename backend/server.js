const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const app = express();
const db = new sqlite3.Database(path.join(__dirname, 'database', 'finance.db'));
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const JWT_SECRET = 'your_secret_key'; // Use env var in production!
const { authenticateToken } = require('./middleware/auth');

app.use(cors());
app.use(bodyParser.json());

// Serve static frontend
const publicDir = path.join(__dirname, '../frontend');
app.use(express.static(publicDir));
app.get('/', (_req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

// ----------- Asset Routes -----------
app.get('/api/assets', authenticateToken, (req, res) => {
  db.all('SELECT * FROM assets WHERE user_id = ? ORDER BY name', [req.user.id], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.post('/api/assets', authenticateToken, (req, res) => {
  const { name, type, balance } = req.body;
  db.run('INSERT INTO assets (name, type, balance, user_id) VALUES (?, ?, ?, ?)', 
    [name, type, balance, req.user.id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ id: this.lastID });
  });
});

app.put('/api/assets/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { balance } = req.body;
  db.run('UPDATE assets SET balance = ? WHERE id = ? AND user_id = ?', 
    [balance, id, req.user.id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Asset not found or not owned by user' });
      return;
    }
    res.json({ success: true });
  });
});

app.delete('/api/assets/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM assets WHERE id = ? AND user_id = ?', [id, req.user.id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Asset not found or not owned by user' });
      return;
    }
    res.json({ success: true });
  });
});

app.delete('/api/categories/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM categories WHERE id = ? AND user_id = ?', [id, req.user.id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Category not found or not owned by user' });
      return;
    }
    res.json({ success: true });
  });
});

app.delete('/api/budgets/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM budgets WHERE id = ? AND user_id = ?', [id, req.user.id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Budget not found or not owned by user' });
      return;
    }
    res.json({ success: true });
  });
});

app.delete('/api/expenses/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  
  // First get the expense to know the amount and asset
  db.get('SELECT amount, asset_id FROM expenses WHERE id = ? AND user_id = ?', [id, req.user.id], (err, expense) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (!expense) {
      res.status(404).json({ error: 'Expense not found' });
      return;
    }
    
    // Start transaction
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');
      
      // Delete the expense
      db.run('DELETE FROM expenses WHERE id = ?', [id], function(err) {
        if (err) {
          db.run('ROLLBACK');
          res.status(500).json({ error: err.message });
          return;
        }
        
        // Add back to asset balance
        db.run('UPDATE assets SET balance = balance + ? WHERE id = ?', [expense.amount, expense.asset_id], function(err2) {
          if (err2) {
            db.run('ROLLBACK');
            res.status(500).json({ error: err2.message });
            return;
          }
          
          db.run('COMMIT');
          res.json({ success: true });
        });
      });
    });
  });
});

// ----------- Income Routes -----------
app.get('/api/income', authenticateToken, (req, res) => {
  const { month, year } = req.query;
  let query = `
    SELECT income.*, assets.name as asset_name
    FROM income 
      LEFT JOIN assets ON income.asset_id = assets.id
    WHERE income.user_id = ? AND assets.user_id = ?
  `;
  let params = [req.user.id, req.user.id];
  
  if (month && year) {
    query += ' AND strftime("%m", income.date) = ? AND strftime("%Y", income.date) = ?';
    params.push(month.padStart(2, '0'), year.toString());
  }
  
  query += ' ORDER BY income.date DESC';
  
  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.post('/api/income', authenticateToken, (req, res) => {
  let { date, amount, source, asset_id, description } = req.body;
  const dateToUse = date && date.trim() ? date : new Date().toISOString().slice(0, 10);
  
  // Start a transaction
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    
    // Insert income
    db.run('INSERT INTO income (date, amount, source, asset_id, description, user_id) VALUES (?, ?, ?, ?, ?, ?)', 
      [dateToUse, amount, source, asset_id, description, req.user.id], function(err) {
      if (err) {
        db.run('ROLLBACK');
        res.status(500).json({ error: err.message });
        return;
      }
      
      // Add to asset balance
      db.run('UPDATE assets SET balance = balance + ? WHERE id = ?', [amount, asset_id], function(err2) {
        if (err2) {
          db.run('ROLLBACK');
          res.status(500).json({ error: err2.message });
          return;
        }
        
        db.run('COMMIT');
        res.json({ id: this.lastID });
      });
    });
  });
});

app.delete('/api/income/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  
  // First get the income to know the amount and asset
  db.get('SELECT amount, asset_id FROM income WHERE id = ? AND user_id = ?', [id, req.user.id], (err, income) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (!income) {
      res.status(404).json({ error: 'Income not found' });
      return;
    }
    
    // Start transaction
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');
      
      // Delete the income
      db.run('DELETE FROM income WHERE id = ?', [id], function(err) {
        if (err) {
          db.run('ROLLBACK');
          res.status(500).json({ error: err.message });
          return;
        }
        
        // Subtract from asset balance
        db.run('UPDATE assets SET balance = balance - ? WHERE id = ?', [income.amount, income.asset_id], function(err2) {
          if (err2) {
            db.run('ROLLBACK');
            res.status(500).json({ error: err2.message });
            return;
          }
          
          db.run('COMMIT');
          res.json({ success: true });
        });
      });
    });
  });
});

// ----------- Category Routes -----------
app.get('/api/categories', authenticateToken, (req, res) => {
  db.all('SELECT * FROM categories WHERE user_id = ? ORDER BY name', [req.user.id], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.post('/api/categories', authenticateToken, (req, res) => {
  const { name } = req.body;
  db.run('INSERT INTO categories (name, user_id) VALUES (?, ?)', [name, req.user.id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ id: this.lastID });
  });
});

// ----------- Budget Routes -----------
app.get('/api/budgets', authenticateToken, (req, res) => {
  const { month, year } = req.query;
  let query = `
    SELECT budgets.*, categories.name as category_name
    FROM budgets 
    LEFT JOIN categories ON budgets.category_id = categories.id
    WHERE budgets.user_id = ? AND categories.user_id = ?
  `;
  let params = [req.user.id, req.user.id];
  
  if (month && year) {
    query += ' AND budgets.month = ? AND budgets.year = ?';
    params.push(month, parseInt(year));
  }
  
  query += ' ORDER BY budgets.month, budgets.year, categories.name';
  
  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.post('/api/budgets', authenticateToken, (req, res) => {
  const { month, year, category_id, amount } = req.body;
  db.run('INSERT INTO budgets (month, year, category_id, amount, user_id) VALUES (?, ?, ?, ?, ?)', 
    [month, year, category_id, amount, req.user.id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ id: this.lastID });
  });
});

// ----------- Expenses Routes -----------
app.get('/api/expenses', authenticateToken, (req, res) => {
  const { month, year } = req.query;
  let query = `
    SELECT expenses.*, categories.name as category_name, assets.name as asset_name
    FROM expenses 
      LEFT JOIN categories ON expenses.category_id = categories.id
      LEFT JOIN assets ON expenses.asset_id = assets.id
    WHERE expenses.user_id = ? AND categories.user_id = ? AND assets.user_id = ?
  `;
  let params = [req.user.id, req.user.id, req.user.id];
  
  if (month && year) {
    query += ' AND strftime("%m", expenses.date) = ? AND strftime("%Y", expenses.date) = ?';
    params.push(month.padStart(2, '0'), year.toString());
  }
  
  query += ' ORDER BY expenses.date DESC';
  
  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.post('/api/expenses', authenticateToken, (req, res) => {
  let { date, amount, category_id, asset_id, description } = req.body;
  const dateToUse = date && date.trim() ? date : new Date().toISOString().slice(0, 10);
  
  // Start a transaction
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    
    // Insert expense
    db.run('INSERT INTO expenses (date, amount, category_id, asset_id, description, user_id) VALUES (?, ?, ?, ?, ?, ?)', 
      [dateToUse, amount, category_id, asset_id, description, req.user.id], function(err) {
      if (err) {
        db.run('ROLLBACK');
        res.status(500).json({ error: err.message });
        return;
      }
      
      // Deduct from asset balance
      db.run('UPDATE assets SET balance = balance - ? WHERE id = ?', [amount, asset_id], function(err2) {
        if (err2) {
          db.run('ROLLBACK');
          res.status(500).json({ error: err2.message });
          return;
        }
        
        db.run('COMMIT');
        res.json({ id: this.lastID });
      });
    });
  });
});

// ----------- Analytics Routes -----------
app.get('/api/analytics/budget-vs-expenses', authenticateToken, (req, res) => {
  const { month, year } = req.query;
  
  if (!month || !year) {
    res.status(400).json({ error: 'Month and year are required' });
    return;
  }
  
  // Get budgets for the month
  db.all(`
    SELECT categories.name as category, budgets.amount as budget_amount
    FROM budgets 
    JOIN categories ON budgets.category_id = categories.id
    WHERE budgets.month = ? AND budgets.year = ? AND budgets.user_id = ? AND categories.user_id = ?
  `, [month, parseInt(year), req.user.id, req.user.id], (err, budgetRows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    // Get expenses for the month
    db.all(`
      SELECT categories.name as category, SUM(expenses.amount) as spent_amount
      FROM expenses 
      JOIN categories ON expenses.category_id = categories.id
      WHERE strftime("%m", expenses.date) = ? AND strftime("%Y", expenses.date) = ? 
        AND expenses.user_id = ? AND categories.user_id = ?
      GROUP BY categories.name
    `, [month.padStart(2, '0'), year.toString(), req.user.id, req.user.id], (err2, expenseRows) => {
      if (err2) {
        res.status(500).json({ error: err2.message });
        return;
      }
      
      // Combine budget and expense data
      const budgetMap = {};
      budgetRows.forEach(row => {
        budgetMap[row.category] = row.budget_amount;
      });
      
      const expenseMap = {};
      expenseRows.forEach(row => {
        expenseMap[row.category] = row.spent_amount;
      });
      
      const result = [];
      const allCategories = new Set([...Object.keys(budgetMap), ...Object.keys(expenseMap)]);
      
      allCategories.forEach(category => {
        const budget = budgetMap[category] || 0;
        const spent = expenseMap[category] || 0;
        const remaining = budget - spent;
        const percentage = budget > 0 ? (spent / budget) * 100 : 0;
        
        result.push({
          category,
          budget,
          spent,
          remaining,
          percentage: Math.round(percentage * 100) / 100,
          status: remaining >= 0 ? 'under' : 'over'
        });
      });
      
      res.json(result);
    });
  });
});

app.get('/api/analytics/expense-summary', authenticateToken, (req, res) => {
  const { month, year } = req.query;
  
  let query = `
    SELECT 
      categories.name as category,
      SUM(expenses.amount) as total_amount,
      COUNT(*) as transaction_count
    FROM expenses 
    JOIN categories ON expenses.category_id = categories.id
    WHERE expenses.user_id = ? AND categories.user_id = ?
  `;
  let params = [req.user.id, req.user.id];
  
  if (month && year) {
    query += ' AND strftime("%m", expenses.date) = ? AND strftime("%Y", expenses.date) = ?';
    params.push(month.padStart(2, '0'), year.toString());
  }
  
  query += ' GROUP BY categories.name ORDER BY total_amount DESC';
  
  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.get('/api/analytics/asset-summary', authenticateToken, (req, res) => {
  db.all(`
    SELECT 
      assets.name,
      assets.type,
      assets.balance,
      COALESCE(SUM(expenses.amount), 0) as total_spent,
      COALESCE(SUM(income.amount), 0) as total_income
    FROM assets 
    LEFT JOIN expenses ON assets.id = expenses.asset_id
    LEFT JOIN income ON assets.id = income.asset_id
    WHERE assets.user_id = ? AND (expenses.user_id = ? OR expenses.user_id IS NULL) 
      AND (income.user_id = ? OR income.user_id IS NULL)
    GROUP BY assets.id
    ORDER BY assets.name
  `, [req.user.id, req.user.id, req.user.id], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.get('/api/analytics/income-summary', authenticateToken, (req, res) => {
  const { month, year } = req.query;
  
  let query = `
    SELECT 
      income.source,
      SUM(income.amount) as total_amount,
      COUNT(*) as transaction_count
    FROM income 
    WHERE income.user_id = ?
  `;
  let params = [req.user.id];
  
  if (month && year) {
    query += ' AND strftime("%m", income.date) = ? AND strftime("%Y", income.date) = ?';
    params.push(month.padStart(2, '0'), year.toString());
  }
  
  query += ' GROUP BY income.source ORDER BY total_amount DESC';
  
  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.get('/api/analytics/cash-flow', authenticateToken, (req, res) => {
  const { month, year } = req.query;
  
  if (!month || !year) {
    res.status(400).json({ error: 'Month and year are required' });
    return;
  }
  
  // Get total income for the month
  db.get(`
    SELECT COALESCE(SUM(amount), 0) as total_income
    FROM income 
    WHERE strftime("%m", date) = ? AND strftime("%Y", date) = ? AND user_id = ?
  `, [month.padStart(2, '0'), year.toString(), req.user.id], (err, incomeResult) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    // Get total expenses for the month
    db.get(`
      SELECT COALESCE(SUM(amount), 0) as total_expenses
      FROM expenses 
      WHERE strftime("%m", date) = ? AND strftime("%Y", date) = ? AND user_id = ?
    `, [month.padStart(2, '0'), year.toString(), req.user.id], (err2, expenseResult) => {
      if (err2) {
        res.status(500).json({ error: err2.message });
        return;
      }
      
      const totalIncome = incomeResult.total_income;
      const totalExpenses = expenseResult.total_expenses;
      const netCashFlow = totalIncome - totalExpenses;
      
      res.json({
        total_income: totalIncome,
        total_expenses: totalExpenses,
        net_cash_flow: netCashFlow,
        savings_rate: totalIncome > 0 ? ((netCashFlow / totalIncome) * 100) : 0
      });
    });
  });
});

// Register
app.post('/api/register', (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) return res.status(400).json({ error: 'All fields required' });
  const hash = bcrypt.hashSync(password, 10);
  db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)', [username, email, hash], function(err) {
    if (err) return res.status(400).json({ error: 'Email already exists' });
    res.json({ success: true });
  });
});
// Login
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  db.get('SELECT * FROM users WHERE email = ?', [email], (err, user) => {
    if (err || !user) return res.status(400).json({ error: 'Invalid credentials' });
    if (!bcrypt.compareSync(password, user.password)) return res.status(400).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user.id, username: user.username, email: user.email }, JWT_SECRET, { expiresIn: '2h' });
    res.json({ token, username: user.username });
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Backend API running on http://localhost:${PORT}`));
