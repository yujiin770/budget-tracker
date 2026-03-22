const API = {
    baseURL: '/api/v1',
    supabaseClient: null,
    
    // Initialize Supabase client
    init() {
        if (!this.supabaseClient && window.ENV) {
            this.supabaseClient = window.supabase.createClient(
                window.ENV.SUPABASE_URL,
                window.ENV.SUPABASE_ANON_KEY
            );
        }
        return this.supabaseClient;
    },
    
    // Get auth token from Supabase session
    async getToken() {
        const client = this.init();
        if (!client) return null;
        
        try {
            const { data: { session }, error } = await client.auth.getSession();
            if (error) {
                console.error('Error getting session:', error);
                return null;
            }
            console.log('Got session token:', !!session?.access_token);
            return session?.access_token;
        } catch (error) {
            console.error('Error getting token:', error);
            return null;
        }
    },
    
    // Generic request method with auth
    async request(endpoint, options = {}) {
        try {
            const token = await this.getToken();
            
            console.log(`Making ${options.method || 'GET'} request to ${endpoint}, Token exists: ${!!token}`);
            
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token ? `Bearer ${token}` : '',
                    ...options.headers
                },
                ...options
            });
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                console.error('API Error Response:', errorData);
                throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
            }
            
            return await response.json();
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

// Initialize API on load
API.init();