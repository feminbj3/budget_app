const API = 'http://localhost:3000/api';
let currentMonth = new Date().getMonth() + 1;
let currentYear = new Date().getFullYear();

// Helper function to get auth headers
function getAuthHeaders() {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : ''
  };
}

// Chart instances
let budgetChart, expenseCategoryChart, trendChart;

// Global error handler to prevent page reloads
window.addEventListener('error', (e) => {
  console.error('Global error:', e.error);
});

function showApp(loggedIn) {
  const landingPage = document.getElementById('landingPage');
  const appContainer = document.getElementById('appContainer');
  
  if (loggedIn) {
    landingPage.style.display = 'none';
    appContainer.style.display = 'block';
    // Update user display name
    const username = localStorage.getItem('username') || 'User';
    document.getElementById('userDisplayName').textContent = username;
  } else {
    landingPage.style.display = 'flex';
    appContainer.style.display = 'none';
  }
}

// Enhanced Landing page functions
function showLoginModal() {
  const modal = new bootstrap.Modal(document.getElementById('loginModal'));
  modal.show();
  
  // Auto-focus on email field after modal is shown
  setTimeout(() => {
    document.getElementById('loginEmail').focus();
  }, 500);
}

function showSignupModal() {
  const modal = new bootstrap.Modal(document.getElementById('signupModal'));
  modal.show();
  
  // Auto-focus on username field after modal is shown
  setTimeout(() => {
    document.getElementById('signupUsername').focus();
  }, 500);
}

function switchToLogin() {
  bootstrap.Modal.getOrCreateInstance(document.getElementById('signupModal')).hide();
  setTimeout(() => showLoginModal(), 300);
}

function switchToSignup() {
  bootstrap.Modal.getOrCreateInstance(document.getElementById('loginModal')).hide();
  setTimeout(() => showSignupModal(), 300);
}

// Scroll to top functionality
function scrollToTop() {
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });
}

// Show/hide scroll to top button based on scroll position
window.addEventListener('scroll', function() {
  const scrollTopBtn = document.querySelector('.scroll-top');
  if (window.scrollY > 300) {
    scrollTopBtn.classList.add('show');
  } else {
    scrollTopBtn.classList.remove('show');
  }
});

function showModal(id) {
  const modal = new bootstrap.Modal(document.getElementById(id));
  modal.show();
}

// On page load, check auth
if (!localStorage.getItem('token')) {
  showApp(false);
  // Don't auto-show login modal - let user choose
} else {
  showApp(true);
  // Check if remember me was enabled
  if (localStorage.getItem('rememberMe') === 'true') {
    // User chose to be remembered, keep them logged in
    console.log('User session remembered');
  }
}

// Enhanced Signup with validation
const signupForm = document.getElementById('signupForm');
if (signupForm) {
  // Password strength validation
  const signupPassword = document.getElementById('signupPassword');
  const signupConfirmPassword = document.getElementById('signupConfirmPassword');
  const passwordStrength = document.getElementById('signupPasswordStrength');
  const passwordMatch = document.getElementById('signupPasswordMatch');
  const signupSubmitBtn = document.getElementById('signupSubmitBtn');

  // Password visibility toggles
  document.getElementById('toggleSignupPassword').addEventListener('click', function() {
    const type = signupPassword.getAttribute('type') === 'password' ? 'text' : 'password';
    signupPassword.setAttribute('type', type);
    this.querySelector('i').classList.toggle('fa-eye');
    this.querySelector('i').classList.toggle('fa-eye-slash');
  });

  document.getElementById('toggleSignupConfirmPassword').addEventListener('click', function() {
    const type = signupConfirmPassword.getAttribute('type') === 'password' ? 'text' : 'password';
    signupConfirmPassword.setAttribute('type', type);
    this.querySelector('i').classList.toggle('fa-eye');
    this.querySelector('i').classList.toggle('fa-eye-slash');
  });

  // Password strength checker
  function checkPasswordStrength(password) {
    let strength = 0;
    let feedback = [];

    if (password.length >= 8) strength += 1;
    else feedback.push('At least 8 characters');

    if (/[a-z]/.test(password)) strength += 1;
    else feedback.push('Lowercase letter');

    if (/[A-Z]/.test(password)) strength += 1;
    else feedback.push('Uppercase letter');

    if (/[0-9]/.test(password)) strength += 1;
    else feedback.push('Number');

    if (/[^A-Za-z0-9]/.test(password)) strength += 1;
    else feedback.push('Special character');

    return { strength, feedback };
  }

  // Real-time validation for username
  document.getElementById('signupUsername').addEventListener('input', function() {
    const username = this.value.trim();
    if (username.length < 3) {
      this.classList.add('is-invalid');
      this.classList.remove('is-valid');
    } else if (username.length >= 3) {
      this.classList.remove('is-invalid');
      this.classList.add('is-valid');
    }
  });

  // Real-time validation for email
  document.getElementById('signupEmail').addEventListener('input', function() {
    const email = this.value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (email && !emailRegex.test(email)) {
      this.classList.add('is-invalid');
      this.classList.remove('is-valid');
    } else if (email && emailRegex.test(email)) {
      this.classList.remove('is-invalid');
      this.classList.add('is-valid');
    }
  });

  signupPassword.addEventListener('input', function() {
    const { strength, feedback } = checkPasswordStrength(this.value);
    const strengthClasses = ['', 'weak', 'fair', 'good', 'strong'];
    const strengthTexts = ['', 'Weak', 'Fair', 'Good', 'Strong'];
    
    passwordStrength.className = `password-strength ${strengthClasses[strength]}`;
    
    if (this.value) {
      passwordStrength.innerHTML = `<small class="text-muted">${strengthTexts[strength]} password</small>`;
    } else {
      passwordStrength.innerHTML = '';
    }
    
    // Check password match
    if (signupConfirmPassword.value) {
      checkPasswordMatch();
    }
  });

  signupConfirmPassword.addEventListener('input', checkPasswordMatch);

  function checkPasswordMatch() {
    if (signupPassword.value && signupConfirmPassword.value) {
      if (signupPassword.value === signupConfirmPassword.value) {
        passwordMatch.textContent = '✓ Passwords match';
        passwordMatch.className = 'password-match match';
      } else {
        passwordMatch.textContent = '✗ Passwords do not match';
        passwordMatch.className = 'password-match no-match';
      }
    } else {
      passwordMatch.textContent = '';
      passwordMatch.className = 'password-match';
    }
  }

  signupForm.onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    
    // Validate form
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    // Check password match
    if (signupPassword.value !== signupConfirmPassword.value) {
      showNotification('Passwords do not match', 'error');
      return;
    }

    // Check terms agreement
    if (!document.getElementById('signupTerms').checked) {
      showNotification('Please agree to the Terms of Service', 'error');
      return;
    }

    // Show loading state
    const btnText = signupSubmitBtn.querySelector('.btn-text');
    const btnLoading = signupSubmitBtn.querySelector('.btn-loading');
    btnText.classList.add('d-none');
    btnLoading.classList.remove('d-none');
    signupSubmitBtn.disabled = true;
    
    try {
      const res = await fetch('http://localhost:3000/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: form.username.value,
          email: form.email.value,
          password: form.password.value
        })
      });
      
      const data = await res.json();
      
      if (res.ok && data.success) {
        bootstrap.Modal.getOrCreateInstance(document.getElementById('signupModal')).hide();
        showNotification('Registration successful! Please log in.', 'success');
        setTimeout(() => showLoginModal(), 1000);
        form.reset();
        passwordStrength.innerHTML = '';
        passwordMatch.textContent = '';
      } else {
        showNotification(data.error || 'Registration failed', 'error');
      }
    } catch (error) {
      console.error('Signup error:', error);
      showNotification('Network error. Please try again.', 'error');
    } finally {
      // Reset button state
      btnText.classList.remove('d-none');
      btnLoading.classList.add('d-none');
      signupSubmitBtn.disabled = false;
    }
  };
}

// Enhanced Login with validation
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  // Password visibility toggle for login
  document.getElementById('toggleLoginPassword').addEventListener('click', function() {
    const loginPassword = document.getElementById('loginPassword');
    const type = loginPassword.getAttribute('type') === 'password' ? 'text' : 'password';
    loginPassword.setAttribute('type', type);
    this.querySelector('i').classList.toggle('fa-eye');
    this.querySelector('i').classList.toggle('fa-eye-slash');
  });

  // Add forgot password functionality
  const forgotPasswordLink = document.querySelector('#loginModal a[href="#"]');
  if (forgotPasswordLink) {
    forgotPasswordLink.addEventListener('click', function(e) {
      e.preventDefault();
      showNotification('Password reset functionality coming soon!', 'error');
    });
  }

  loginForm.onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    
    // Validate form
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    // Additional validation
    const email = form.email.value.trim();
    const password = form.password.value;
    
    if (!email || !password) {
      showNotification('Please fill in all fields', 'error');
      return;
    }

    // Show loading state
    const loginSubmitBtn = document.getElementById('loginSubmitBtn');
    const btnText = loginSubmitBtn.querySelector('.btn-text');
    const btnLoading = loginSubmitBtn.querySelector('.btn-loading');
    btnText.classList.add('d-none');
    btnLoading.classList.remove('d-none');
    loginSubmitBtn.disabled = true;
    
    try {
      const res = await fetch('http://localhost:3000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email.value,
          password: form.password.value
        })
      });
      
      const data = await res.json();
      
      if (res.ok && data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('username', data.username);
        
        // Handle remember me
        if (document.getElementById('rememberMe').checked) {
          localStorage.setItem('rememberMe', 'true');
        } else {
          localStorage.removeItem('rememberMe');
        }
        
        bootstrap.Modal.getOrCreateInstance(document.getElementById('loginModal')).hide();
        showApp(true);
        form.reset();
        showNotification('Login successful! Welcome back!', 'success');
        
        // Load data after successful login
        setTimeout(() => {
          loadAll();
          setupEventListeners();
        }, 500);
      } else {
        showNotification(data.error || 'Invalid email or password', 'error');
      }
    } catch (error) {
      console.error('Login error:', error);
      showNotification('Network error. Please try again.', 'error');
    } finally {
      // Reset button state
      btnText.classList.remove('d-none');
      btnLoading.classList.add('d-none');
      loginSubmitBtn.disabled = false;
    }
  };
}

// Logout button
document.addEventListener('DOMContentLoaded', () => {
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.onclick = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      location.reload();
    };
  }
});

document.addEventListener('DOMContentLoaded', () => {
  console.log('DOM loaded, initializing app...');
  if (!ensureAuthenticated()) return;
  
  // Set current month/year
  document.getElementById('monthSelector').value = currentMonth.toString().padStart(2, '0');
  document.getElementById('yearSelector').value = currentYear.toString();
  
  // Initialize with a small delay to ensure everything is ready
  setTimeout(() => {
    loadAll();
    setupEventListeners();
  }, 100);
});

function setupEventListeners() {
  console.log('Setting up event listeners...');
  
  // Budget form
  const budgetForm = document.getElementById('budgetForm');
  if (budgetForm) {
    budgetForm.onsubmit = async (e) => {
      e.preventDefault();
      console.log('Budget form submitted');
      
      const form = e.target;
      const month = document.getElementById('monthSelector').value;
      const year = parseInt(document.getElementById('yearSelector').value);
      
      try {
        const response = await fetch(`${API}/budgets`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            month: month,
            year: year,
            category_id: +form.category_id.value,
            amount: +form.amount.value
          })
        });
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        form.reset();
        await loadBudgetAnalysis();
        showNotification('Budget added successfully!', 'success');
      } catch (error) {
        console.error('Budget error:', error);
        showNotification('Error adding budget', 'error');
      }
    };
  }

  // Category form
  const categoryForm = document.getElementById('categoryForm');
  if (categoryForm) {
    categoryForm.onsubmit = async (e) => {
      e.preventDefault();
      console.log('Category form submitted');
      
      const form = e.target;
      
      try {
        const response = await fetch(`${API}/categories`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ name: form.name.value })
        });
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        form.reset();
        await loadCategories();
        showNotification('Category added successfully!', 'success');
      } catch (error) {
        console.error('Category error:', error);
        showNotification('Error adding category', 'error');
      }
    };
  }

  // Expense form
  const expenseForm = document.getElementById('expenseForm');
  if (expenseForm) {
    expenseForm.onsubmit = async (e) => {
      e.preventDefault();
      console.log('Expense form submitted');
      
      const form = e.target;
      
      try {
        const response = await fetch(`${API}/expenses`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            date: form.date.value,
            amount: +form.amount.value,
            category_id: +form.category_id.value,
            asset_id: +form.asset_id.value,
            description: form.description.value
          })
        });
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        form.reset();
        await Promise.all([loadExpenses(), loadAssets(), loadBudgetAnalysis()]);
        showNotification('Expense logged successfully!', 'success');
      } catch (error) {
        console.error('Expense error:', error);
        showNotification('Error logging expense', 'error');
      }
    };
  }

  // Asset form
  const assetForm = document.getElementById('assetForm');
  if (assetForm) {
    assetForm.onsubmit = async (e) => {
      e.preventDefault();
      console.log('Asset form submitted');
      
      const form = e.target;
      
      try {
        const response = await fetch(`${API}/assets`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            name: form.name.value,
            type: form.type.value,
            balance: +form.balance.value
          })
        });
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        form.reset();
        await loadAssets();
        showNotification('Asset added successfully!', 'success');
      } catch (error) {
        console.error('Asset error:', error);
        showNotification('Error adding asset', 'error');
      }
    };
  }

  // Income form
  const incomeForm = document.getElementById('incomeForm');
  if (incomeForm) {
    incomeForm.onsubmit = async (e) => {
      e.preventDefault();
      console.log('Income form submitted');
      
      const form = e.target;
      
      try {
        const response = await fetch(`${API}/income`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            date: form.date.value,
            amount: +form.amount.value,
            source: form.source.value,
            asset_id: +form.asset_id.value,
            description: form.description.value
          })
        });
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        form.reset();
        await Promise.all([loadIncome(), loadAssets()]);
        showNotification('Income logged successfully!', 'success');
      } catch (error) {
        console.error('Income error:', error);
        showNotification('Error logging income', 'error');
      }
    };
  }

  // Load data button
  const loadDataBtn = document.getElementById('loadDataBtn');
  if (loadDataBtn) {
    loadDataBtn.onclick = () => {
      currentMonth = document.getElementById('monthSelector').value;
      currentYear = parseInt(document.getElementById('yearSelector').value);
      loadAll();
    };
  }
  
  console.log('Event listeners setup complete');
}

// Load all data
async function loadAll() {
  await Promise.all([
    loadCategories(),
    loadAssets(),
    loadExpenses(),
    loadIncome(),
    loadBudgetAnalysis(),
    loadAnalytics()
  ]);
}

// Categories
async function loadCategories() {
  try {
    const cats = await fetch(`${API}/categories`, {
      headers: getAuthHeaders()
    }).then(r => r.json());
    
    if (cats.length === 0) {
      // Seed with default categories
      const defaultCategories = ['Food', 'Transport', 'Bills', 'Shopping', 'Entertainment', 'Healthcare', 'Education', 'Investment'];
      for (const name of defaultCategories) {
        await fetch(`${API}/categories`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({name})
        });
      }
      setTimeout(loadCategories, 1000);
      return;
    }
    
    // Update dropdowns
    ['budgetCategory', 'expenseCategory'].forEach(id => {
      const sel = document.getElementById(id);
      sel.innerHTML = cats.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    });
  } catch (error) {
    console.error('Error loading categories:', error);
  }
}

// Assets
async function loadAssets() {
  try {
    const assets = await fetch(`${API}/assets`, {
      headers: getAuthHeaders()
    }).then(r => r.json());
    
    // Update expense asset dropdown
    document.getElementById('expenseAsset').innerHTML = assets.map(a =>
      `<option value="${a.id}">${a.name} (₹${a.balance.toLocaleString()})</option>`
    ).join('');
    
    // Update income asset dropdown
    document.getElementById('incomeAsset').innerHTML = assets.map(a =>
      `<option value="${a.id}">${a.name} (₹${a.balance.toLocaleString()})</option>`
    ).join('');
    
    // Update assets table
    document.getElementById('assetsTable').innerHTML = `
      <div class="table-responsive">
        <table class="table table-hover">
          <thead class="table-dark">
            <tr>
              <th>Asset Name</th>
              <th>Type</th>
              <th>Current Balance</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${assets.map(a => `
              <tr>
                <td><strong>${a.name}</strong></td>
                <td><span class="badge bg-info">${a.type}</span></td>
                <td><span class="fw-bold text-primary">₹${a.balance.toLocaleString()}</span></td>
                <td>
                  <button class="btn btn-sm btn-outline-primary me-1" onclick="updateAssetBalance(${a.id}, '${a.name}', ${a.balance})">
                    <i class="fas fa-edit"></i>
                  </button>
                  <button class="btn btn-sm btn-outline-danger" onclick="deleteAsset(${a.id}, '${a.name}')">
                    <i class="fas fa-trash"></i>
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    
    // Update asset summary
    loadAssetSummary();
  } catch (error) {
    console.error('Error loading assets:', error);
  }
}

// Budget Analysis
async function loadBudgetAnalysis() {
  try {
    const month = document.getElementById('monthSelector').value;
    const year = parseInt(document.getElementById('yearSelector').value);
    
    // First load budgets for the month
    const budgets = await fetch(`${API}/budgets?month=${month}&year=${year}`, {
      headers: getAuthHeaders()
    }).then(r => r.json());
    
    // Then load budget vs expenses analysis
    const analysis = await fetch(`${API}/analytics/budget-vs-expenses?month=${month}&year=${year}`, {
      headers: getAuthHeaders()
    }).then(r => r.json());
    
    // Show budgets table
    document.getElementById('budgetAnalysis').innerHTML = `
      <div class="row mb-4">
        <div class="col-12">
          <h5>Current Budgets for ${month}/${year}:</h5>
          <div class="table-responsive">
            <table class="table table-sm">
              <thead class="table-dark">
                <tr>
                  <th>Category</th>
                  <th>Budget Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${budgets.map(b => `
                  <tr>
                    <td><strong>${b.category_name || 'Unknown'}</strong></td>
                    <td><span class="fw-bold text-primary">₹${b.amount.toLocaleString()}</span></td>
                    <td>
                      <button class="btn btn-sm btn-outline-danger" onclick="deleteBudget(${b.id})">
                        <i class="fas fa-trash"></i>
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div class="row">
        <h5>Budget vs Expenses Analysis:</h5>
        ${analysis.map(item => {
          const statusClass = item.status === 'over' ? 'budget-over' : 
                             item.percentage > 80 ? 'budget-warning' : 'budget-under';
          const statusIcon = item.status === 'over' ? 'fas fa-exclamation-triangle' : 
                           item.percentage > 80 ? 'fas fa-exclamation-circle' : 'fas fa-check-circle';
          
          return `
            <div class="col-md-6 mb-3">
              <div class="budget-status ${statusClass}">
                <div class="d-flex justify-content-between align-items-center">
                  <div>
                    <h6 class="mb-1"><i class="${statusIcon} me-2"></i>${item.category}</h6>
                    <small>Budget: ₹${item.budget.toLocaleString()} | Spent: ₹${item.spent.toLocaleString()}</small>
                  </div>
                  <div class="text-end">
                    <div class="fw-bold">₹${item.remaining.toLocaleString()}</div>
                    <small>${item.percentage}% used</small>
                  </div>
                </div>
                <div class="progress mt-2">
                  <div class="progress-bar ${item.percentage > 100 ? 'bg-danger' : item.percentage > 80 ? 'bg-warning' : 'bg-success'}" 
                       style="width: ${Math.min(item.percentage, 100)}%"></div>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
    
    // Update budget chart
    updateBudgetChart(analysis);
  } catch (error) {
    console.error('Error loading budget analysis:', error);
  }
}

// Expenses
async function loadExpenses() {
  try {
    const month = document.getElementById('monthSelector').value;
    const year = parseInt(document.getElementById('yearSelector').value);
    
    const expenses = await fetch(`${API}/expenses?month=${month}&year=${year}`, {
      headers: getAuthHeaders()
    }).then(r => r.json());
    
    // Update expenses table
    document.getElementById('expensesTable').innerHTML = `
      <div class="table-responsive">
        <table class="table table-hover">
          <thead class="table-dark">
            <tr>
              <th>Date</th>
              <th>Amount</th>
              <th>Category</th>
              <th>Asset</th>
              <th>Description</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${expenses.map(e => `
              <tr>
                <td>${new Date(e.date).toLocaleDateString()}</td>
                <td><span class="fw-bold text-danger">₹${e.amount.toLocaleString()}</span></td>
                <td><span class="badge bg-secondary">${e.category_name || 'Unknown'}</span></td>
                <td><span class="badge bg-info">${e.asset_name || 'Unknown'}</span></td>
                <td>${e.description || '-'}</td>
                <td>
                  <button class="btn btn-sm btn-outline-danger" onclick="deleteExpense(${e.id})">
                    <i class="fas fa-trash"></i>
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    
    // Update expense stats
    updateExpenseStats(expenses);
    
    // Update expense chart
    updateExpenseChart(expenses);
  } catch (error) {
    console.error('Error loading expenses:', error);
  }
}

// Income
async function loadIncome() {
  try {
    const month = document.getElementById('monthSelector').value;
    const year = parseInt(document.getElementById('yearSelector').value);
    
    const income = await fetch(`${API}/income?month=${month}&year=${year}`, {
      headers: getAuthHeaders()
    }).then(r => r.json());
    
    // Update income table
    document.getElementById('incomeTable').innerHTML = `
      <div class="table-responsive">
        <table class="table table-hover">
          <thead class="table-dark">
            <tr>
              <th>Date</th>
              <th>Amount</th>
              <th>Source</th>
              <th>Asset</th>
              <th>Description</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${income.map(i => `
              <tr>
                <td>${new Date(i.date).toLocaleDateString()}</td>
                <td><span class="fw-bold text-success">₹${i.amount.toLocaleString()}</span></td>
                <td><span class="badge bg-success">${i.source}</span></td>
                <td><span class="badge bg-info">${i.asset_name || 'Unknown'}</span></td>
                <td>${i.description || '-'}</td>
                <td>
                  <button class="btn btn-sm btn-outline-danger" onclick="deleteIncome(${i.id})">
                    <i class="fas fa-trash"></i>
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    
    // Update income stats
    updateIncomeStats(income);
  } catch (error) {
    console.error('Error loading income:', error);
  }
}

// Asset Summary
async function loadAssetSummary() {
  try {
    const summary = await fetch(`${API}/analytics/asset-summary`, {
      headers: getAuthHeaders()
    }).then(r => r.json());
    
    const totalBalance = summary.reduce((sum, asset) => sum + asset.balance, 0);
    const totalSpent = summary.reduce((sum, asset) => sum + asset.total_spent, 0);
    const totalIncome = summary.reduce((sum, asset) => sum + asset.total_income, 0);
    
    document.getElementById('assetSummary').innerHTML = `
      <div class="row text-center">
        <div class="col-md-4">
          <div class="summary-card">
            <h4><i class="fas fa-wallet me-2"></i>Total Balance</h4>
            <h2 class="mb-0">₹${totalBalance.toLocaleString()}</h2>
          </div>
        </div>
        <div class="col-md-4">
          <div class="summary-card">
            <h4><i class="fas fa-chart-line me-2"></i>Total Spent</h4>
            <h2 class="mb-0">₹${totalSpent.toLocaleString()}</h2>
          </div>
        </div>
        <div class="col-md-4">
          <div class="summary-card">
            <h4><i class="fas fa-money-bill-wave me-2"></i>Total Income</h4>
            <h2 class="mb-0 text-success">₹${totalIncome.toLocaleString()}</h2>
          </div>
        </div>
      </div>
      <div class="mt-3">
        <h6>Asset Breakdown:</h6>
        ${summary.map(asset => `
          <div class="asset-card">
            <div class="d-flex justify-content-between align-items-center">
              <div>
                <strong>${asset.name}</strong>
                <br><small class="text-muted">${asset.type}</small>
              </div>
              <div class="text-end">
                <div class="fw-bold text-primary">₹${asset.balance.toLocaleString()}</div>
                <small class="text-muted">
                  Spent: ₹${asset.total_spent.toLocaleString()} | 
                  Income: ₹${asset.total_income.toLocaleString()}
                </small>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  } catch (error) {
    console.error('Error loading asset summary:', error);
  }
}

// Analytics
async function loadAnalytics() {
  try {
    console.log('Loading analytics...');
    const month = document.getElementById('monthSelector').value;
    const year = parseInt(document.getElementById('yearSelector').value);
    
    console.log(`Analytics for month: ${month}, year: ${year}`);
    
    const [expenseSummary, incomeSummary, cashFlow] = await Promise.all([
      fetch(`${API}/analytics/expense-summary?month=${month}&year=${year}`, {
        headers: getAuthHeaders()
      }).then(r => r.json()),
      fetch(`${API}/analytics/income-summary?month=${month}&year=${year}`, {
        headers: getAuthHeaders()
      }).then(r => r.json()),
      fetch(`${API}/analytics/cash-flow?month=${month}&year=${year}`, {
        headers: getAuthHeaders()
      }).then(r => r.json())
    ]);
    
    console.log('Analytics data loaded:', { expenseSummary, incomeSummary, cashFlow });
    
    // Update cash flow overview
    document.getElementById('cashFlowOverview').innerHTML = `
      <div class="row text-center">
        <div class="col-md-6">
          <div class="summary-card">
            <h6>Total Income</h6>
            <h4 class="text-success">₹${(cashFlow.total_income || 0).toLocaleString()}</h4>
          </div>
        </div>
        <div class="col-md-6">
          <div class="summary-card">
            <h6>Total Expenses</h6>
            <h4 class="text-danger">₹${(cashFlow.total_expenses || 0).toLocaleString()}</h4>
          </div>
        </div>
      </div>
      <div class="row text-center mt-3">
        <div class="col-md-6">
          <div class="summary-card">
            <h6>Net Cash Flow</h6>
            <h4 class="${(cashFlow.net_cash_flow || 0) >= 0 ? 'text-success' : 'text-danger'}">₹${(cashFlow.net_cash_flow || 0).toLocaleString()}</h4>
          </div>
        </div>
        <div class="col-md-6">
          <div class="summary-card">
            <h6>Savings Rate</h6>
            <h4 class="${(cashFlow.savings_rate || 0) >= 0 ? 'text-success' : 'text-danger'}">${(cashFlow.savings_rate || 0).toFixed(1)}%</h4>
          </div>
        </div>
      </div>
    `;
    
    // Update monthly overview
    const totalExpenses = (expenseSummary || []).reduce((sum, item) => sum + (item.total_amount || 0), 0);
    const totalTransactions = (expenseSummary || []).reduce((sum, item) => sum + (item.transaction_count || 0), 0);
    const avgTransaction = totalTransactions > 0 ? totalExpenses / totalTransactions : 0;
    
    document.getElementById('monthlyOverview').innerHTML = `
      <div class="row text-center mb-4">
        <div class="col-md-4">
          <div class="summary-card">
            <h5>Total Expenses</h5>
            <h3>₹${totalExpenses.toLocaleString()}</h3>
          </div>
        </div>
        <div class="col-md-4">
          <div class="summary-card">
            <h5>Transactions</h5>
            <h3>${expenseSummary.reduce((sum, item) => sum + item.transaction_count, 0)}</h3>
          </div>
        </div>
        <div class="col-md-4">
          <div class="summary-card">
            <h5>Avg Transaction</h5>
            <h3>₹${avgTransaction.toLocaleString()}</h3>
          </div>
        </div>
      </div>
      <div class="mt-3">
        <h6>Top Spending Categories:</h6>
        ${(expenseSummary || []).length > 0 ? 
          expenseSummary.slice(0, 5).map((item, index) => `
            <div class="d-flex justify-content-between align-items-center mb-2">
              <div>
                <span class="badge bg-primary me-2">#${index + 1}</span>
                ${item.category}
              </div>
              <div class="fw-bold">₹${(item.total_amount || 0).toLocaleString()}</div>
            </div>
          `).join('') : 
          '<p class="text-muted">No spending data available for this month.</p>'
        }
      </div>
    `;
    
    // Update income overview
    const totalIncome = (incomeSummary || []).reduce((sum, item) => sum + (item.total_amount || 0), 0);
    const totalIncomeTransactions = (incomeSummary || []).reduce((sum, item) => sum + (item.transaction_count || 0), 0);
    const avgIncomeTransaction = totalIncomeTransactions > 0 ? totalIncome / totalIncomeTransactions : 0;
    
    document.getElementById('incomeOverview').innerHTML = `
      <div class="row text-center mb-4">
        <div class="col-md-4">
          <div class="summary-card">
            <h5>Total Income</h5>
            <h3 class="text-success">₹${totalIncome.toLocaleString()}</h3>
          </div>
        </div>
        <div class="col-md-4">
          <div class="summary-card">
            <h5>Transactions</h5>
            <h3>${incomeSummary.reduce((sum, item) => sum + item.transaction_count, 0)}</h3>
          </div>
        </div>
        <div class="col-md-4">
          <div class="summary-card">
            <h5>Avg Transaction</h5>
            <h3>₹${avgIncomeTransaction.toLocaleString()}</h3>
          </div>
        </div>
      </div>
      <div class="mt-3">
        <h6>Top Income Sources:</h6>
        ${(incomeSummary || []).length > 0 ? 
          incomeSummary.slice(0, 5).map((item, index) => `
            <div class="d-flex justify-content-between align-items-center mb-2">
              <div>
                <span class="badge bg-success me-2">#${index + 1}</span>
                ${item.source}
              </div>
              <div class="fw-bold text-success">₹${(item.total_amount || 0).toLocaleString()}</div>
            </div>
          `).join('') : 
          '<p class="text-muted">No income data available for this month.</p>'
        }
      </div>
    `;
    
    // Update trend chart
    updateTrendChart(expenseSummary);
    
    // Show message if no data
    if ((!expenseSummary || expenseSummary.length === 0) && 
        (!incomeSummary || incomeSummary.length === 0)) {
      document.getElementById('cashFlowOverview').innerHTML = `
        <div class="text-center text-muted">
          <i class="fas fa-chart-bar fa-3x mb-3"></i>
          <h5>No Data Available</h5>
          <p>Add some expenses and income to see your analytics here.</p>
        </div>
      `;
    }
  } catch (error) {
    console.error('Error loading analytics:', error);
    // Show error message
    document.getElementById('cashFlowOverview').innerHTML = `
      <div class="text-center text-danger">
        <i class="fas fa-exclamation-triangle fa-3x mb-3"></i>
        <h5>Error Loading Analytics</h5>
        <p>Please try refreshing the page.</p>
      </div>
    `;
  }
}

// Charts
function updateBudgetChart(data) {
  console.log('Updating budget chart with data:', data);
  const ctx = document.getElementById('budgetChart');
  
  if (!ctx) {
    console.error('Budget chart canvas element not found!');
    return;
  }
  
  if (budgetChart) budgetChart.destroy();
  
  if (!data || data.length === 0) {
    console.log('No data for budget chart, showing empty state');
    ctx.style.display = 'none';
    return;
  }
  
  ctx.style.display = 'block';
  const labels = data.map(item => item.category);
  const budgetData = data.map(item => item.budget);
  const spentData = data.map(item => item.spent);
  
  budgetChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Budget',
          data: budgetData,
          backgroundColor: 'rgba(54, 162, 235, 0.8)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 1
        },
        {
          label: 'Spent',
          data: spentData,
          backgroundColor: 'rgba(255, 99, 132, 0.8)',
          borderColor: 'rgba(255, 99, 132, 1)',
          borderWidth: 1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'Budget vs Expenses'
        },
        legend: {
          position: 'bottom'
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value) {
              return '₹' + value.toLocaleString();
            }
          }
        }
      }
    }
  });
}

function updateExpenseChart(expenses) {
  const ctx = document.getElementById('expenseCategoryChart');
  if (expenseCategoryChart) expenseCategoryChart.destroy();
  
  // Group by category
  const categoryTotals = {};
  expenses.forEach(expense => {
    if (!categoryTotals[expense.category_name]) {
      categoryTotals[expense.category_name] = 0;
    }
    categoryTotals[expense.category_name] += expense.amount;
  });
  
  const labels = Object.keys(categoryTotals);
  const data = Object.values(categoryTotals);
  
  expenseCategoryChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: [
          '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0',
          '#9966FF', '#FF9F40', '#FF6384', '#C9CBCF'
        ]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'Expenses by Category'
        },
        legend: {
          position: 'bottom'
        }
      }
    }
  });
}

function updateTrendChart(data) {
  console.log('Updating trend chart with data:', data);
  const ctx = document.getElementById('trendChart');
  
  if (!ctx) {
    console.error('Trend chart canvas element not found!');
    return;
  }
  
  if (trendChart) trendChart.destroy();
  
  if (!data || data.length === 0) {
    console.log('No data for trend chart, showing empty state');
    ctx.style.display = 'none';
    return;
  }
  
  ctx.style.display = 'block';
  const labels = data.map(item => item.category);
  const values = data.map(item => item.total_amount);
  
  trendChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Amount Spent',
        data: values,
        borderColor: 'rgba(75, 192, 192, 1)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        tension: 0.1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'Spending Trends'
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value) {
              return '₹' + value.toLocaleString();
            }
          }
        }
      }
    }
  });
}

function updateExpenseStats(expenses) {
  const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const avgAmount = expenses.length > 0 ? totalAmount / expenses.length : 0;
  const categoryCount = new Set(expenses.map(exp => exp.category_name)).size;
  
  document.getElementById('expenseStats').innerHTML = `
    <div class="row text-center">
      <div class="col-md-4">
        <div class="summary-card">
          <h6>Total Spent</h6>
          <h4 class="mb-0">₹${totalAmount.toLocaleString()}</h4>
        </div>
      </div>
      <div class="col-md-4">
        <div class="summary-card">
          <h6>Avg Transaction</h6>
          <h4 class="mb-0">₹${avgAmount.toLocaleString()}</h4>
        </div>
      </div>
      <div class="col-md-4">
        <div class="summary-card">
          <h6>Categories</h6>
          <h4 class="mb-0">${categoryCount}</h4>
        </div>
      </div>
    </div>
  `;
}

function updateIncomeStats(income) {
  const totalAmount = income.reduce((sum, inc) => sum + inc.amount, 0);
  const avgAmount = income.length > 0 ? totalAmount / income.length : 0;
  const sourceCount = new Set(income.map(inc => inc.source)).size;
  
  document.getElementById('incomeStats').innerHTML = `
    <div class="row text-center">
      <div class="col-md-4">
        <div class="summary-card">
          <h6>Total Income</h6>
          <h4 class="mb-0 text-success">₹${totalAmount.toLocaleString()}</h4>
        </div>
      </div>
      <div class="col-md-4">
        <div class="summary-card">
          <h6>Avg Transaction</h6>
          <h4 class="mb-0">₹${avgAmount.toLocaleString()}</h4>
        </div>
      </div>
      <div class="col-md-4">
        <div class="summary-card">
          <h6>Sources</h6>
          <h4 class="mb-0">${sourceCount}</h4>
        </div>
      </div>
    </div>
  `;
}

// Utility functions
function updateAssetBalance(id, name, currentBalance) {
  const newBalance = prompt(`Update balance for ${name}:`, currentBalance);
  if (newBalance !== null && !isNaN(newBalance)) {
    fetch(`${API}/assets/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ balance: parseFloat(newBalance) })
    }).then(() => {
      loadAssets();
      showNotification('Asset balance updated!', 'success');
    }).catch(() => {
      showNotification('Error updating balance', 'error');
    });
  }
}

function deleteAsset(id, name) {
  if (confirm(`Are you sure you want to delete ${name}?`)) {
    fetch(`${API}/assets/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    }).then(() => {
      loadAssets();
      showNotification('Asset deleted successfully!', 'success');
    }).catch(() => {
      showNotification('Error deleting asset', 'error');
    });
  }
}

function deleteExpense(id) {
  if (confirm('Are you sure you want to delete this expense?')) {
    fetch(`${API}/expenses/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    }).then(() => {
      loadExpenses();
      loadAssets();
      loadBudgetAnalysis();
      showNotification('Expense deleted successfully!', 'success');
    }).catch(() => {
      showNotification('Error deleting expense', 'error');
    });
  }
}

function deleteIncome(id) {
  if (confirm('Are you sure you want to delete this income?')) {
    fetch(`${API}/income/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    }).then(() => {
      loadIncome();
      loadAssets();
      showNotification('Income deleted successfully!', 'success');
    }).catch(() => {
      showNotification('Error deleting income', 'error');
    });
  }
}

function deleteBudget(id) {
  if (confirm('Are you sure you want to delete this budget?')) {
    fetch(`${API}/budgets/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    }).then(() => {
      loadBudgetAnalysis();
      showNotification('Budget deleted successfully!', 'success');
    }).catch(() => {
      showNotification('Error deleting budget', 'error');
    });
  }
}

function showNotification(message, type) {
  // Create notification element
  const notification = document.createElement('div');
  notification.className = `alert alert-${type === 'success' ? 'success' : 'danger'} alert-dismissible fade show position-fixed`;
  notification.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px; max-width: 400px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);';
  
  // Add icon based on type
  const icon = type === 'success' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle';
  notification.innerHTML = `
    <div class="d-flex align-items-center">
      <i class="${icon} me-2"></i>
      <span>${message}</span>
    </div>
    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  `;
  
  document.body.appendChild(notification);
  
  // Auto remove after 4 seconds for success, 5 seconds for errors
  const duration = type === 'success' ? 4000 : 5000;
  setTimeout(() => {
    if (notification.parentNode) {
      notification.remove();
    }
  }, duration);
}

// ...existing code...

// Helper function to check authentication and redirect if not logged in
function ensureAuthenticated() {
  const token = localStorage.getItem('token');
  if (!token) {
    showApp(false);
    // Show login modal instead of redirecting to a non-existent page
    try { showLoginModal(); } catch (_) {}
    return false;
  }
  return true;
}

// Update loadAll to check authentication before loading data
async function loadAll() {
  if (!ensureAuthenticated()) return;
  await Promise.all([
    loadCategories(),
    loadAssets(),
    loadExpenses(),
    loadIncome(),
    loadBudgetAnalysis(),
    loadAnalytics()
  ]);
}

// On page load, check auth and load dashboard only for logged-in user
document.addEventListener('DOMContentLoaded', () => {
  console.log('DOM loaded, initializing app...');
  if (ensureAuthenticated()) {
    // Set current month/year
    document.getElementById('monthSelector').value = currentMonth.toString().padStart(2, '0');
    document.getElementById('yearSelector').value = currentYear.toString();
    setTimeout(() => {
      loadAll();
      setupEventListeners();
    }, 100);
  }
});

// ...existing code...