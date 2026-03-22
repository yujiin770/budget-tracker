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
                tbody.innerHTML = '<tr><td colspan="5" class="loading">Error loading transactions. Please refresh.</td></tr>';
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
    
    // Add new transaction
    async add(transactionData) {
        try {
            console.log('Adding transaction:', transactionData);
            const result = await API.createTransaction(transactionData);
            console.log('Transaction added:', result);
            await this.load();
            await Dashboard.updateSummary();
            await Charts.update(this.transactions, this.categories);
            return true;
        } catch (error) {
            console.error('Failed to add transaction:', error);
            alert('Failed to add transaction: ' + error.message);
            return false;
        }
    },
    
    // Delete transaction
    async delete(id) {
        if (!confirm('Are you sure you want to delete this transaction?')) return;
        
        try {
            await API.deleteTransaction(id);
            await this.load();
            await Dashboard.updateSummary();
            await Charts.update(this.transactions, this.categories);
            alert('Transaction deleted successfully!');
        } catch (error) {
            console.error('Failed to delete transaction:', error);
            alert('Failed to delete transaction: ' + error.message);
        }
    },
    
    // Edit transaction
    edit(id) {
        console.log('Edit transaction:', id);
        alert('Edit feature coming soon!');
    }
};