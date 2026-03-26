const API = {
    baseURL: '/api/v1',
    supabaseClient: null,
    
    // Initialize Supabase client with persistence
    init() {
        if (!this.supabaseClient && window.ENV && window.supabase) {
            console.log('Initializing Supabase client...');
            this.supabaseClient = window.supabase.createClient(
                window.ENV.SUPABASE_URL,
                window.ENV.SUPABASE_ANON_KEY,
                {
                    auth: {
                        persistSession: true,
                        autoRefreshToken: true,
                        detectSessionInUrl: true
                    }
                }
            );
        }
        return this.supabaseClient;
    },
    
    // Get auth token from Supabase session
    async getToken() {
        const client = this.init();
        if (!client) {
            console.error('Supabase client not initialized');
            return null;
        }
        
        try {
            // Force refresh session if needed
            const { data: { session }, error } = await client.auth.getSession();
            
            if (error) {
                console.error('Error getting session:', error);
                return null;
            }
            
            if (!session) {
                console.log('No active session found');
                // Check localStorage for user data as fallback
                const localUser = localStorage.getItem('budget_user');
                if (!localUser) {
                    return null;
                }
                console.log('Found user in localStorage but no session');
                return null;
            }
            
            console.log('✅ Got access token for user:', session.user.email);
            return session.access_token;
        } catch (error) {
            console.error('Error getting token:', error);
            return null;
        }
    },
    
    // Generic request method with auth
    async request(endpoint, options = {}) {
        try {
            const token = await this.getToken();
            
            if (!token) {
                console.error('❌ No authentication token available');
                // Check if we have user data but no token
                const localUser = localStorage.getItem('budget_user');
                if (localUser) {
                    console.log('User data exists but no session token - redirecting to login');
                }
                window.location.href = '/index.html';
                throw new Error('User not authenticated');
            }
            
            console.log(`Making ${options.method || 'GET'} request to ${endpoint}`);
            
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                    ...options.headers
                },
                ...options
            });
            
            if (!response.ok) {
                const data = await response.json().catch(() => ({}));
                
                if (response.status === 401) {
                    console.log('Token expired or invalid');
                    // Try to refresh the session
                    const client = this.init();
                    const { data: { session }, error } = await client.auth.refreshSession();
                    
                    if (error || !session) {
                        console.log('Session refresh failed, redirecting to login');
                        localStorage.removeItem('budget_user');
                        window.location.href = '/index.html';
                        throw new Error('Session expired. Please login again.');
                    }
                    
                    // Retry the request with new token
                    return this.request(endpoint, options);
                }
                
                throw new Error(data.error || data.message || `HTTP error! status: ${response.status}`);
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

// Make API globally available
window.API = API;