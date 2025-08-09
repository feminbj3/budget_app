# Personal Finance Tracker

A comprehensive budget management application built with Node.js, Express, SQLite, and vanilla JavaScript with Bootstrap UI.

## Features

### 🎯 Budget Management

- Set monthly budgets for different categories
- Track budget vs actual expenses
- Visual progress indicators showing budget utilization
- Color-coded status (under budget, warning, over budget)

### 💰 Expense Tracking

- Log expenses with date, amount, category, and asset source
- Automatic deduction from asset balances
- Multi-category expense tracking
- Detailed expense history with descriptions

### 🏦 Asset Management

- Track multiple assets (Bank accounts, Cash, Investments, Gold, etc.)
- Real-time balance updates
- Asset type categorization
- Spending analysis per asset

### 📊 Analytics & Charts

- Budget vs Expenses comparison charts
- Category-wise expense breakdown
- Monthly spending trends
- Asset summary and balance tracking
- Interactive Chart.js visualizations

### 🎨 Modern UI

- Responsive Bootstrap design
- Beautiful gradient backgrounds
- Font Awesome icons
- Real-time notifications
- Month/Year selector for data filtering

## Tech Stack

**Frontend:**

- Vanilla JavaScript
- HTML5 & CSS3
- Bootstrap 5.3.2
- Chart.js for visualizations
- Font Awesome icons

**Backend:**

- Node.js
- Express.js
- SQLite database
- RESTful API

**Database Schema:**

- Users (for future multi-user support)
- Assets (bank accounts, investments, etc.)
- Categories (expense categories)
- Budgets (monthly budget allocations)
- Expenses (transaction records)

## Installation & Setup

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Backend Setup

```bash
cd backend
npm install
node database/init_db.js  # Initialize database
npm start  # Start server on port 3000
```

### Frontend Setup

```bash
cd frontend
# Open index.html in your browser
# Or serve with a local server:
python -m http.server 8000
# Then visit http://localhost:8000
```

## Usage Guide

### 1. Getting Started

1. Start the backend server
2. Open the frontend in your browser
3. Select the current month/year from the dropdown
4. Click "Load" to fetch data

### 2. Setting Up Assets

1. Go to the "Assets" tab
2. Add your assets (bank accounts, cash, investments, etc.)
3. Set initial balances for each asset

### 3. Creating Categories

1. In the "Budget" tab, use the "Add New Category" form
2. Create categories like: Food, Transport, Bills, Shopping, etc.
3. Categories are automatically available for both budgets and expenses

### 4. Setting Budgets

1. Select a category from the dropdown
2. Enter the monthly budget amount
3. Click "Add Budget"
4. View budget vs expenses analysis with visual indicators

### 5. Logging Expenses

1. Go to the "Expenses" tab
2. Fill in the expense details:
   - Date
   - Amount
   - Category
   - Asset (source of payment)
   - Description (optional)
3. Click "Log Expense"
4. Asset balance is automatically updated

### 6. Viewing Analytics

- **Budget Tab**: See budget utilization and remaining amounts
- **Expenses Tab**: View recent transactions and category breakdown
- **Assets Tab**: Check asset balances and spending per asset
- **Analytics Tab**: Monthly overview and spending trends

## API Endpoints

### Assets

- `GET /api/assets` - Get all assets
- `POST /api/assets` - Create new asset
- `PUT /api/assets/:id` - Update asset balance

### Categories

- `GET /api/categories` - Get all categories
- `POST /api/categories` - Create new category

### Budgets

- `GET /api/budgets` - Get budgets (with optional month/year filter)
- `POST /api/budgets` - Create new budget

### Expenses

- `GET /api/expenses` - Get expenses (with optional month/year filter)
- `POST /api/expenses` - Log new expense

### Analytics

- `GET /api/analytics/budget-vs-expenses` - Budget vs expenses analysis
- `GET /api/analytics/expense-summary` - Expense summary by category
- `GET /api/analytics/asset-summary` - Asset summary with spending

## Key Features Explained

### Budget Tracking

- Set monthly budgets for different categories
- Visual progress bars show budget utilization
- Color-coded status indicators:
  - 🟢 Green: Under budget
  - 🟡 Yellow: Warning (>80% used)
  - 🔴 Red: Over budget

### Asset Integration

- Every expense is linked to an asset source
- Automatic balance deduction when logging expenses
- Track spending patterns per asset
- Update asset balances manually if needed

### Multi-Category Support

- Create custom expense categories
- Categories are shared between budgets and expenses
- Category-wise analysis and charts

### Real-time Updates

- All data updates in real-time
- Automatic chart refreshes
- Success/error notifications
- Asset balances update immediately after expenses

## Database Structure

```sql
-- Users table (for future multi-user support)
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT
);

-- Assets table
CREATE TABLE assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  type TEXT,
  balance REAL
);

-- Categories table
CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT
);

-- Budgets table
CREATE TABLE budgets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  month TEXT,
  year INTEGER,
  category_id INTEGER,
  amount REAL,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- Expenses table
CREATE TABLE expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT,
  amount REAL,
  category_id INTEGER,
  asset_id INTEGER,
  description TEXT,
  FOREIGN KEY (category_id) REFERENCES categories(id),
  FOREIGN KEY (asset_id) REFERENCES assets(id)
);
```

## Future Enhancements

- User authentication and multi-user support
- Export data to CSV/PDF
- Budget templates and recurring budgets
- Investment tracking and portfolio management
- Bill reminders and notifications
- Mobile app version
- Data backup and restore functionality

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is open source and available under the MIT License.
