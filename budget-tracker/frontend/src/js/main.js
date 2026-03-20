// At the top, import auth check
import { checkAuth } from './auth.js';

// Modify initializeApp to use authenticated user
async function initializeApp() {
    try {
        // Get current user from localStorage
        const user = JSON.parse(localStorage.getItem('budget_user'));
        
        if (!user) {
            window.location.href = '/login.html';
            return;
        }
        
        // Update UI with user info
        document.getElementById('userName').textContent = user.name || user.email;
        document.getElementById('userEmail').textContent = user.email;
        document.getElementById('userRole').textContent = `Role: ${user.role}`;
        
        // Load categories and transactions (now with user_id)
        await Transactions.loadCategories();
        await Transactions.load();
        await Dashboard.updateSummary();
        await Charts.update(Transactions.transactions, Transactions.categories);
        
        // Load admin features if user is admin
        if (user.role === 'admin') {
            const Admin = await import('./modules/admin.js');
            Admin.default.init();
        }
        
        console.log('✅ App initialized successfully');
    } catch (error) {
        console.error('❌ Failed to initialize app:', error);
        showNotification('Failed to load data', 'error');
    }
}

// Main application entry point
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Budget Tracker starting...');
    
    // Initialize app
    await initializeApp();
    
    // Setup event listeners
    setupEventListeners();
});

// Initialize application
async function initializeApp() {
    try {
        // Load categories first
        await Transactions.loadCategories();
        
        // Load transactions
        await Transactions.load();
        
        // Update dashboard
        await Dashboard.updateSummary();
        
        // Update charts
        await Charts.update(Transactions.transactions, Transactions.categories);
        
        // Set default date in modal
        setDefaultDate();
        
        console.log('✅ App initialized successfully');
    } catch (error) {
        console.error('❌ Failed to initialize app:', error);
        showNotification('Failed to load data', 'error');
    }
}

// Setup event listeners
function setupEventListeners() {
    // Add transaction button
    const addBtn = document.getElementById('addTransactionBtn');
    const modal = document.getElementById('transactionModal');
    const closeBtn = document.querySelector('.close-btn');
    const cancelBtn = document.getElementById('cancelBtn');
    const form = document.getElementById('transactionForm');
    
    if (addBtn) {
        addBtn.addEventListener('click', () => {
            modal.classList.add('show');
        });
    }
    
    // Close modal
    const closeModal = () => {
        modal.classList.remove('show');
        form.reset();
        setDefaultDate();
    };
    
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    
    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });
    
    // Form submit
    if (form) {
        form.addEventListener('submit', handleTransactionSubmit);
    }
    
    // Transaction type change (for future enhancements)
    const typeSelect = document.getElementById('transactionType');
    if (typeSelect) {
        typeSelect.addEventListener('change', (e) => {
            console.log('Type changed:', e.target.value);
        });
    }
}

// Handle transaction form submission
async function handleTransactionSubmit(e) {
    e.preventDefault();
    
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    // Show loading state
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    submitBtn.disabled = true;
    
    const transaction = {
        amount: parseFloat(document.getElementById('transactionAmount').value),
        category_id: parseInt(document.getElementById('transactionCategory').value),
        description: document.getElementById('transactionDescription').value,
        transaction_date: document.getElementById('transactionDate').value,
        type: document.getElementById('transactionType').value
    };
    
    const success = await Transactions.add(transaction);
    
    if (success) {
        // Close modal and reset form
        document.getElementById('transactionModal').classList.remove('show');
        form.reset();
        setDefaultDate();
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
    
    // Add animation keyframes
    const style = document.createElement('style');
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
    `;
    document.head.appendChild(style);
    
    // Add to body
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}