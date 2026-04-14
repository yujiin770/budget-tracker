// ============================================================================
// SIMPLIFIED API CLIENT - Handles all backend communication
// ============================================================================
const API = {
    baseURL: '/api/v1',
    
    // Make an authenticated request
    async request(endpoint, options = {}) {
        try {
            // Get valid access token from auth manager
            const token = await AuthManager.getAccessToken();
            
            if (!token) {
                console.error('❌ No valid token available');
                AuthManager.redirectToLogin();
                throw new Error('Not authenticated');
            }
            
            const method = options.method || 'GET';
            console.log(`📤 ${method} ${endpoint}`);
            
            // Make the request
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                    ...options.headers
                },
                body: options.body ? JSON.stringify(options.body) : undefined
            });
            
            // Handle errors
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                
                if (response.status === 401) {
                    console.error('❌ Unauthorized - redirecting to login');
                    AuthManager.redirectToLogin();
                    throw new Error('Session expired');
                }
                
                const errorMsg = errorData.error || `HTTP ${response.status}`;
                console.error(`❌ API Error: ${errorMsg}`);
                throw new Error(errorMsg);
            }
            
            const data = await response.json();
            console.log(`✅ Success: ${method} ${endpoint}`);
            return data;
        } catch (error) {
            console.error(`❌ Request failed: ${error.message}`);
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
            body: transaction
        });
    },
    
    async updateTransaction(id, transaction) {
        return this.request(`/transactions/${id}`, {
            method: 'PUT',
            body: transaction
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

// Make API globally available
window.API = API;