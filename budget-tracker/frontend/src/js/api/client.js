const API = {
    baseURL: '/api/v1',
    
    // Get auth token from session
    async getToken() {
        const { data: { session } } = await supabase.auth.getSession();
        return session?.access_token;
    },
    
    // Generic request method with auth
    async request(endpoint, options = {}) {
        try {
            const token = await this.getToken();
            
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token ? `Bearer ${token}` : '',
                    ...options.headers
                },
                ...options
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('API Request Failed:', error);
            throw error;
        }
    },
    
    // Transactions
    async getTransactions() {
        return this.request('/transactions');
    },
    
    async createTransaction(transaction) {
        return this.request('/transactions', {
            method: 'POST',
            body: JSON.stringify(transaction)
        });
    },
    
    async updateTransaction(id, transaction) {
        return this.request(`/transactions/${id}`, {
            method: 'PUT',
            body: JSON.stringify(transaction)
        });
    },
    
    async deleteTransaction(id) {
        return this.request(`/transactions/${id}`, {
            method: 'DELETE'
        });
    },
    
    // Categories
    async getCategories() {
        return this.request('/categories');
    }
};