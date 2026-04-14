// ============================================================================
// DASHBOARD INITIALIZATION
// ============================================================================

document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Dashboard initializing...');
    
    // Verify user is logged in (already done by auth manager, but double-check)
    const sessionData = AuthManager.getSessionData();
    
    if (!sessionData) {
        console.log('No session, redirecting to login');
        window.location.href = '/index.html';
        return;
    }
    
    console.log('✅ User logged in as:', sessionData.email);
    
    // Load dashboard data
    try {
        console.log('📊 Loading dashboard data...');
        
        // Load categories first
        await Transactions.loadCategories();
        
        // Load transactions
        await Transactions.load();
        
        // Update dashboard
        await Dashboard.updateSummary();
        
        // Update charts
        if (Transactions.transactions && Transactions.categories) {
            await Charts.update(Transactions.transactions, Transactions.categories);
        }
        
        // Set default date
        setDefaultDate();
        
        console.log('✅ Dashboard ready!');
    } catch (error) {
        console.error('❌ Failed to load dashboard:', error);
        showNotification('Failed to load data', 'error');
    }
    
    // Setup event listeners
    setupEventListeners();
});

// Setup event listeners for dashboard interactions
function setupEventListeners() {
    // Add transaction button
    const addBtn = document.getElementById('addTransactionBtn');
    const modal = document.getElementById('transactionModal');
    const closeBtn = document.querySelector('.close-btn');
    const cancelBtn = document.getElementById('cancelBtn');
    const form = document.getElementById('transactionForm');
    
    if (addBtn) {
        addBtn.addEventListener('click', () => {
            modal?.classList.add('show');
        });
    }
    
    // Close modal
    const closeModal = () => {
        modal?.classList.remove('show');
        if (form) form.reset();
        setDefaultDate();
    };
    
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    
    // Close on outside click
    window.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });
    
    // Form submit
    if (form) {
        form.addEventListener('submit', handleTransactionSubmit);
    }
    
    // Transaction type change
    const typeSelect = document.getElementById('transactionType');
    if (typeSelect) {
        typeSelect.addEventListener('change', (e) => {
            filterCategoriesByType(e.target.value);
        });
    }
}

// Filter categories by transaction type
function filterCategoriesByType(type) {
    const select = document.getElementById('transactionCategory');
    if (!select || !Transactions.categories) return;
    
    const filteredCategories = Transactions.categories.filter(
        cat => cat.type === type
    );
    
    select.innerHTML = '<option value="">Select category</option>' +
        filteredCategories.map(cat => 
            `<option value="${cat.id}">${cat.name}</option>`
        ).join('');
}

// Handle transaction form submission
async function handleTransactionSubmit(e) {
    e.preventDefault();
    
    const form = e.target;
    const submitBtn = document.getElementById('saveTransactionBtn');
    const amountInput = document.getElementById('transactionAmount');
    const amount = parseFloat(amountInput.value);
    const type = document.getElementById('transactionType').value;
    
    // Validate amount
    if (!amount || amount <= 0) {
        showNotification('Please enter a valid amount', 'error');
        amountInput.focus();
        return;
    }
    
    // For expenses, validate balance
    if (type === 'expense') {
        const transactions = await API.getTransactions();
        let balance = 0;
        transactions.forEach(t => {
            balance += t.type === 'income' ? parseFloat(t.amount) : -parseFloat(t.amount);
        });
        
        if (amount > balance) {
            showNotification(
                `Insufficient balance! Current: ₱${balance.toFixed(2)}`,
                'error'
            );
            return;
        }
    }
    
    // Submit transaction
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    }
    
    try {
        const transaction = {
            amount,
            type,
            category_id: document.getElementById('transactionCategory').value,
            description: document.getElementById('transactionDescription').value,
            transaction_date: document.getElementById('transactionDate').value
        };
        
        await API.createTransaction(transaction);
        
        showNotification('Transaction saved!', 'success');
        form.reset();
        setDefaultDate();
        
        // Reload transactions
        await Transactions.load();
        await Dashboard.updateSummary();
        await Charts.update(Transactions.transactions, Transactions.categories);
        
        document.getElementById('transactionModal')?.classList.remove('show');
    } catch (error) {
        showNotification('Failed to save transaction: ' + error.message, 'error');
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Save Transaction';
        }
    }
}

// Set default date to today
function setDefaultDate() {
    const dateInput = document.getElementById('transactionDate');
    if (dateInput) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.value = today;
    }
}

// Show notification
function showNotification(message, type = 'info') {
    console.log(`📢 ${type.toUpperCase()}: ${message}`);
    // You can implement a toast notification here
}
function filterCategoriesByType(type) {
    const select = document.getElementById('transactionCategory');
    if (!select || !Transactions.categories) return;
    
    const filteredCategories = Transactions.categories.filter(
        cat => cat.type === type
    );
    
    select.innerHTML = '<option value="">Select category</option>' +
        filteredCategories.map(cat => 
            `<option value="${cat.id}">${cat.name}</option>`
        ).join('');
}

// Handle transaction form submission
async function handleTransactionSubmit(e) {
    e.preventDefault();
    
    const form = e.target;
    const submitBtn = document.getElementById('saveTransactionBtn');
    const originalText = submitBtn.innerHTML;
    const amountInput = document.getElementById('transactionAmount');
    const amount = parseFloat(amountInput.value);
    const type = document.getElementById('transactionType').value;
    
    // Validate amount
    if (!amount || amount <= 0) {
        showNotification('Please enter a valid amount greater than 0', 'error');
        amountInput.focus();
        return;
    }
    
    // For expenses, validate balance one more time
    if (type === 'expense') {
        const transactions = await API.getTransactions();
        let balance = 0;
        transactions.forEach(t => {
            if (t.type === 'income') {
                balance += parseFloat(t.amount);
            } else {
                balance -= parseFloat(t.amount);
            }
        });
        
        if (amount > balance) {
            showNotification(
                `Insufficient balance! Current balance: ₱${balance.toFixed(2)}. You need ₱${(amount - balance).toFixed(2)} more.`,
                'error'
            );
            return;
        }
    }
    
    // Show loading state
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    submitBtn.disabled = true;
    
    const transaction = {
        amount: amount,
        category_id: parseInt(document.getElementById('transactionCategory').value),
        description: document.getElementById('transactionDescription').value,
        transaction_date: document.getElementById('transactionDate').value,
        type: type
    };
    
    // Validate category
    if (!transaction.category_id) {
        showNotification('Please select a category', 'error');
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
        return;
    }
    
    const success = await Transactions.add(transaction);
    
    if (success) {
        // Close modal and reset form
        document.getElementById('transactionModal').classList.remove('show');
        form.reset();
        setDefaultDate();
        
        // Reset type selector to income
        const typeIncomeBtn = document.getElementById('typeIncomeBtn');
        const typeExpenseBtn = document.getElementById('typeExpenseBtn');
        const transactionTypeHidden = document.getElementById('transactionType');
        
        if (typeIncomeBtn && typeExpenseBtn) {
            typeIncomeBtn.click(); // Reset to income
        }
        
        // Clear warning
        const balanceWarning = document.getElementById('balanceWarning');
        if (balanceWarning) balanceWarning.style.display = 'none';
        
        showNotification('Transaction added successfully!', 'success');
    } else {
        showNotification('Failed to add transaction', 'error');
    }
    
    // Reset button
    submitBtn.innerHTML = originalText;
    submitBtn.disabled = false;
}

// Set default date in modal
function setDefaultDate() {
    const dateInput = document.getElementById('transactionDate');
    if (dateInput) {
        dateInput.value = Formatters.getCurrentDate();
    }
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        background: ${type === 'success' ? '#06d6a0' : '#ef476f'};
        color: white;
        border-radius: 10px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        z-index: 2000;
        display: flex;
        align-items: center;
        gap: 10px;
        animation: slideIn 0.3s ease;
    `;
    
    // Add animation keyframes if not exists
    if (!document.querySelector('#notification-styles')) {
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = `
            @keyframes slideIn {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
            @keyframes slideOut {
                from {
                    transform: translateX(0);
                    opacity: 1;
                }
                to {
                    transform: translateX(100%);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Add to body
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Setup modal with type selector and balance validation
function setupModalWithValidation() {
    const typeIncomeBtn = document.getElementById('typeIncomeBtn');
    const typeExpenseBtn = document.getElementById('typeExpenseBtn');
    const transactionTypeHidden = document.getElementById('transactionType');
    const amountInput = document.getElementById('transactionAmount');
    const balanceWarning = document.getElementById('balanceWarning');
    const balanceWarningText = document.getElementById('balanceWarningText');
    const balanceInfo = document.getElementById('balanceInfo');
    const modalCurrentBalance = document.getElementById('modalCurrentBalance');
    const amountHint = document.getElementById('amountHint');
    
    // Function to update current balance display
    async function updateBalanceDisplay() {
        try {
            const transactions = await API.getTransactions();
            let balance = 0;
            transactions.forEach(t => {
                if (t.type === 'income') {
                    balance += parseFloat(t.amount);
                } else {
                    balance -= parseFloat(t.amount);
                }
            });
            
            if (modalCurrentBalance) {
                modalCurrentBalance.textContent = `₱${balance.toFixed(2)}`;
                if (balanceInfo) balanceInfo.style.display = 'block';
            }
            return balance;
        } catch (error) {
            console.error('Error getting balance:', error);
            return 0;
        }
    }
    
    // Type selector click handlers
    if (typeIncomeBtn) {
        typeIncomeBtn.addEventListener('click', () => {
            typeIncomeBtn.classList.add('active');
            typeIncomeBtn.style.background = '#06d6a0';
            typeIncomeBtn.style.color = 'white';
            typeIncomeBtn.style.borderColor = '#06d6a0';
            
            typeExpenseBtn.classList.remove('active');
            typeExpenseBtn.style.background = 'white';
            typeExpenseBtn.style.color = '#64748b';
            typeExpenseBtn.style.borderColor = '#e2e8f0';
            
            transactionTypeHidden.value = 'income';
            
            // Clear warning when switching to income
            if (balanceWarning) balanceWarning.style.display = 'none';
            if (amountHint) {
                amountHint.textContent = 'Enter positive amount (e.g., 1000.00)';
                amountHint.style.color = '#06d6a0';
            }
            
            // Remove error styling
            if (amountInput) {
                amountInput.classList.remove('error');
                amountInput.classList.add('success');
            }
        });
    }
    
    if (typeExpenseBtn) {
        typeExpenseBtn.addEventListener('click', () => {
            typeExpenseBtn.classList.add('active');
            typeExpenseBtn.style.background = '#ef476f';
            typeExpenseBtn.style.color = 'white';
            typeExpenseBtn.style.borderColor = '#ef476f';
            
            typeIncomeBtn.classList.remove('active');
            typeIncomeBtn.style.background = 'white';
            typeIncomeBtn.style.color = '#64748b';
            typeIncomeBtn.style.borderColor = '#e2e8f0';
            
            transactionTypeHidden.value = 'expense';
            
            if (amountHint) {
                amountHint.textContent = 'Enter expense amount';
                amountHint.style.color = '#ef476f';
            }
            
            // Validate balance when amount is entered
            if (amountInput.value) {
                validateBalanceForExpense(parseFloat(amountInput.value));
            }
        });
    }
    
    // Balance validation function
    async function validateBalanceForExpense(amount) {
        if (!amount || amount <= 0) return true;
        
        try {
            const transactions = await API.getTransactions();
            let balance = 0;
            transactions.forEach(t => {
                if (t.type === 'income') {
                    balance += parseFloat(t.amount);
                } else {
                    balance -= parseFloat(t.amount);
                }
            });
            
            if (amount > balance) {
                if (balanceWarning) {
                    balanceWarning.style.display = 'block';
                    balanceWarningText.innerHTML = `
                        You don't have enough balance to make this expense.<br>
                        <strong>Current Balance:</strong> ₱${balance.toFixed(2)}<br>
                        <strong>Required Amount:</strong> ₱${amount.toFixed(2)}<br>
                        <strong>Shortfall:</strong> ₱${(amount - balance).toFixed(2)}
                    `;
                }
                if (amountInput) amountInput.classList.add('error');
                return false;
            } else {
                if (balanceWarning) balanceWarning.style.display = 'none';
                if (amountInput) {
                    amountInput.classList.remove('error');
                    amountInput.classList.add('success');
                }
                return true;
            }
        } catch (error) {
            console.error('Error validating balance:', error);
            return true;
        }
    }
    
    // Amount input validation
    if (amountInput) {
        amountInput.addEventListener('input', async (e) => {
            const amount = parseFloat(e.target.value);
            const type = transactionTypeHidden.value;
            
            if (type === 'expense' && amount > 0) {
                await validateBalanceForExpense(amount);
            } else {
                if (balanceWarning) balanceWarning.style.display = 'none';
                if (amountInput) {
                    amountInput.classList.remove('error', 'success');
                }
            }
        });
    }
    
    // Update balance when modal opens
    const modal = document.getElementById('transactionModal');
    if (modal) {
        const originalShow = modal.classList.add;
        modal.addEventListener('show', async () => {
            await updateBalanceDisplay();
        });
        
        // Also update when modal opens via click
        const addBtn = document.getElementById('addTransactionBtn');
        if (addBtn) {
            addBtn.addEventListener('click', async () => {
                setTimeout(async () => {
                    await updateBalanceDisplay();
                }, 100);
            });
        }
    }
}

// Call this after DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    setupModalWithValidation();
});