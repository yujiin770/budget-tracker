const Transactions = {
    transactions: [],
    categories: [],
    
    // Load transactions
    async load() {
        try {
            console.log('Loading transactions...');
            this.transactions = await API.getTransactions();
            console.log('Loaded transactions:', this.transactions);
            this.render();
            return this.transactions;
        } catch (error) {
            console.error('Failed to load transactions:', error);
            const tbody = document.getElementById('transactionsList');
            if (tbody) {
                tbody.innerHTML = '的人<td colspan="5" class="loading">Error loading transactions. Please refresh.</td></tr>';
            }
        }
    },
    
    // Load categories
    async loadCategories() {
        try {
            console.log('Loading categories...');
            this.categories = await API.getCategories();
            console.log('Categories loaded:', this.categories);
            this.renderCategoryOptions();
            return this.categories;
        } catch (error) {
            console.error('Failed to load categories:', error);
            const select = document.getElementById('transactionCategory');
            if (select) {
                select.innerHTML = '<option value="">Error loading categories</option>';
            }
        }
    },
    
    // Render category options in select
    renderCategoryOptions() {
        const select = document.getElementById('transactionCategory');
        if (!select) return;
        
        if (!this.categories || this.categories.length === 0) {
            select.innerHTML = '<option value="">No categories available</option>';
            return;
        }
        
        select.innerHTML = '<option value="">Select category</option>' +
            this.categories.map(cat => 
                `<option value="${cat.id}">${cat.name}</option>`
            ).join('');
    },
    
    // Render transactions table
    render() {
        const tbody = document.getElementById('transactionsList');
        if (!tbody) return;
        
        if (!this.transactions || this.transactions.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="loading">No transactions yet. Click "Add Transaction" to get started!</td></tr>';
            return;
        }
        
        tbody.innerHTML = this.transactions.slice(0, 5).map(t => {
            const category = this.categories.find(c => c.id === t.category_id) || 
                            { name: 'Other', icon: 'tag' };
            
            return `
                <tr>
                    <td>${Formatters.formatDate(t.transaction_date)}</td>
                    <td>
                        <span class="category-badge">
                            <i class="fas fa-${category.icon}"></i>
                            ${category.name}
                        </span>
                    </td>
                    <td>${t.description || '-'}</td>
                    <td class="amount-${t.type}">
                        ${Formatters.formatCurrency(t.amount, t.type)}
                    </td>
                    <td>
                        <button class="action-btn" onclick="Transactions.edit(${t.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn" onclick="Transactions.delete(${t.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    },
    
    // Add new transaction with balance validation
    async add(transactionData) {
        try {
            console.log('Adding transaction:', transactionData);
            
            // Show loading state in button
            const submitBtn = document.querySelector('#transactionForm button[type="submit"]');
            const originalText = submitBtn?.innerHTML;
            if (submitBtn) {
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Validating...';
                submitBtn.disabled = true;
            }
            
            const result = await API.createTransaction(transactionData);
            console.log('Transaction added:', result);
            
            // Show success message with new balance
            if (result.newBalance !== undefined) {
                showNotification(
                    `Transaction added! New balance: ₱${result.newBalance.toFixed(2)}`, 
                    'success'
                );
            } else {
                showNotification('Transaction added successfully!', 'success');
            }
            
            await this.load();
            await Dashboard.updateSummary();
            await Charts.update(this.transactions, this.categories);
            return true;
        } catch (error) {
            console.error('Failed to add transaction:', error);
            
            // Handle insufficient balance error
            if (error.message.includes('Insufficient balance') || error.error === 'Insufficient balance') {
                const errorData = error.details || error;
                const currentBalance = errorData.currentBalance || 0;
                const shortfall = errorData.shortfall || (transactionData.amount - currentBalance);
                
                showNotification(
                    `❌ Cannot add expense! Insufficient balance.\n\nCurrent Balance: ₱${currentBalance.toFixed(2)}\nRequired: ₱${transactionData.amount.toFixed(2)}\nShortfall: ₱${shortfall}`,
                    'error'
                );
                
                // Highlight the balance card
                const balanceCard = document.querySelector('.summary-card.balance');
                if (balanceCard) {
                    balanceCard.style.animation = 'shake 0.5s';
                    setTimeout(() => {
                        balanceCard.style.animation = '';
                    }, 500);
                }
            } else {
                showNotification('Failed to add transaction: ' + error.message, 'error');
            }
            return false;
        } finally {
            // Reset button state
            const submitBtn = document.querySelector('#transactionForm button[type="submit"]');
            if (submitBtn) {
                submitBtn.innerHTML = '<span>Save Transaction</span>';
                submitBtn.disabled = false;
            }
        }
    },
    
    // Delete transaction
    async delete(id) {
        if (!confirm('Are you sure you want to delete this transaction?')) return;
        
        try {
            const result = await API.deleteTransaction(id);
            await this.load();
            await Dashboard.updateSummary();
            await Charts.update(this.transactions, this.categories);
            
            if (result.newBalance !== undefined) {
                showNotification(`Transaction deleted! New balance: ₱${result.newBalance.toFixed(2)}`, 'success');
            } else {
                showNotification('Transaction deleted successfully!', 'success');
            }
        } catch (error) {
            console.error('Failed to delete transaction:', error);
            showNotification('Failed to delete transaction: ' + error.message, 'error');
        }
    },
    
    // Edit transaction
    edit(id) {
        console.log('Edit transaction:', id);
        alert('Edit feature coming soon!');
    }
};

// Add shake animation for balance card
const style = document.createElement('style');
style.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-5px); }
        75% { transform: translateX(5px); }
    }
`;
document.head.appendChild(style);