// ============================================================================
// CENTRALIZED AUTH MANAGER - Single source of truth for all authentication
// ============================================================================
const AuthManager = (() => {
    let supabaseClient = null;
    let sessionRefreshTimer = null;
    
    // Initialize Supabase client (single instance)
    function initSupabase() {
        if (!supabaseClient && window.supabase && window.ENV) {
            supabaseClient = window.supabase.createClient(
                window.ENV.SUPABASE_URL,
                window.ENV.SUPABASE_ANON_KEY,
                {
                    auth: {
                        persistSession: true,
                        autoRefreshToken: true,
                        detectSessionInUrl: true,
                        storage: localStorage
                    }
                }
            );
            
            // Listen for auth state changes
            supabaseClient.auth.onAuthStateChange((event, session) => {
                console.log('📡 Auth state changed:', event);
                
                if (event === 'SIGNED_IN' && session) {
                    console.log('✅ User signed in:', session.user.email);
                    saveSessionData(session);
                } else if (event === 'SIGNED_OUT') {
                    console.log('👋 User signed out');
                    clearSessionData();
                    redirectToLogin();
                }
            });
        }
        return supabaseClient;
    }
    
    // Save session to localStorage
    function saveSessionData(session) {
        const userData = {
            id: session.user.id,
            email: session.user.email,
            name: session.user.user_metadata?.full_name || session.user.email.split('@')[0],
            accessToken: session.access_token,
            refreshToken: session.refresh_token,
            expiresAt: session.expires_at,
            loginTime: new Date().toISOString()
        };
        localStorage.setItem('budget_session', JSON.stringify(userData));
        console.log('💾 Session saved:', session.user.email);
    }
    
    // Clear session data
    function clearSessionData() {
        localStorage.removeItem('budget_session');
        localStorage.removeItem('budget_user');
    }
    
    // Get current session data
    function getSessionData() {
        const data = localStorage.getItem('budget_session');
        return data ? JSON.parse(data) : null;
    }
    
    // Check if user is logged in
    async function isLoggedIn() {
        const cached = getSessionData();
        if (!cached) return false;
        
        // Check with Supabase to verify session validity
        const client = initSupabase();
        if (!client) return false;
        
        try {
            const { data: { session } } = await client.auth.getSession();
            return !!session;
        } catch (error) {
            console.error('Session check error:', error);
            return !!cached; // Fall back to localStorage if Supabase fails
        }
    }
    
    // Get valid access token
    async function getAccessToken() {
        const sessionData = getSessionData();
        
        if (!sessionData) {
            console.error('No session data found');
            return null;
        }
        
        // Check if token is still valid (not expired)
        const now = Math.floor(Date.now() / 1000);
        if (sessionData.expiresAt && sessionData.expiresAt > now + 300) { // 5 min buffer
            return sessionData.accessToken;
        }
        
        // Token expiring soon, try to refresh
        console.log('🔄 Token expiring soon, attempting refresh...');
        const client = initSupabase();
        if (!client) return sessionData.accessToken; // Return old token as fallback
        
        try {
            const { data, error } = await client.auth.refreshSession();
            if (error || !data.session) {
                console.error('Token refresh failed:', error?.message);
                return sessionData.accessToken; // Return old token as fallback
            }
            
            // Save new token
            saveSessionData(data.session);
            return data.session.access_token;
        } catch (error) {
            console.error('Refresh error:', error);
            return sessionData.accessToken; // Return old token as fallback
        }
    }
    
    // Login
    async function login(email, password) {
        const client = initSupabase();
        if (!client) throw new Error('Supabase not initialized');
        
        const { data, error } = await client.auth.signInWithPassword({
            email,
            password
        });
        
        if (error) throw error;
        if (!data.session) throw new Error('No session returned');
        
        saveSessionData(data.session);
        return data.user;
    }
    
    // Signup
    async function signup(email, password, fullName) {
        const client = initSupabase();
        if (!client) throw new Error('Supabase not initialized');
        
        const { data, error } = await client.auth.signUp({
            email,
            password,
            options: {
                data: { 
                    full_name: fullName,
                    role: 'user'
                }
            }
        });
        
        if (error) throw error;
        return data.user;
    }
    
    // Logout
    async function logout() {
        const client = initSupabase();
        if (client) {
            try {
                await client.auth.signOut();
            } catch (error) {
                console.error('Logout error:', error);
            }
        }
        
        clearSessionData();
        redirectToLogin();
    }
    
    // Redirect to login
    function redirectToLogin() {
        if (!window.location.pathname.includes('index.html') && 
            !window.location.pathname.includes('signup.html') &&
            window.location.pathname !== '/') {
            window.location.href = '/index.html';
        }
    }
    
    // Initialize on page load
    if (document.readyState === 'loading') {
        // DOM is still loading
        document.addEventListener('DOMContentLoaded', () => {
            console.log('📄 DOM loaded, initializing auth...');
            initSupabase();
            handlePageInit();
        });
    } else {
        // DOM already loaded (script loaded late)
        console.log('📄 DOM already loaded, initializing auth immediately...');
        initSupabase();
        handlePageInit();
    }
    
    // Handle page-specific initialization
    function handlePageInit() {
        // Handle specific page logic
        if (window.location.pathname.includes('dashboard.html')) {
            handleDashboardInit();
        } else if (window.location.pathname === '/' || window.location.pathname.includes('index.html')) {
            handleLoginPageInit();
        } else if (window.location.pathname.includes('signup.html')) {
            handleSignupPageInit();
        }
    }
    
    // Dashboard page initialization
    async function handleDashboardInit() {
        const loggedIn = await isLoggedIn();
        if (!loggedIn) {
            console.log('Not logged in, redirecting to login');
            window.location.href = '/index.html';
            return;
        }
        
        const sessionData = getSessionData();
        if (sessionData) {
            // Update UI with user info
            const userNameEl = document.getElementById('userName');
            const userEmailEl = document.getElementById('userEmail');
            
            if (userNameEl) userNameEl.textContent = sessionData.name;
            if (userEmailEl) userEmailEl.textContent = sessionData.email;
            
            console.log('✅ Dashboard ready for user:', sessionData.email);
        }
    }
    
    // Login page initialization
    async function handleLoginPageInit() {
        const loggedIn = await isLoggedIn();
        if (loggedIn) {
            console.log('Already logged in, redirecting to dashboard');
            window.location.href = '/dashboard.html';
            return;
        }
        
        const form = document.getElementById('loginForm');
        if (form) {
            form.addEventListener('submit', handleLoginSubmit);
        }
    }
    
    // Login form submission
    async function handleLoginSubmit(e) {
        e.preventDefault();
        
        const email = document.getElementById('email')?.value.trim();
        const password = document.getElementById('password')?.value;
        const loginBtn = document.getElementById('loginBtn');
        const errorDiv = document.getElementById('errorMessage');
        
        if (!email || !password) {
            if (errorDiv) {
                errorDiv.textContent = 'Please enter both email and password';
                errorDiv.style.display = 'block';
            }
            return;
        }
        
        if (loginBtn) {
            loginBtn.disabled = true;
            loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';
        }
        
        try {
            await login(email, password);
            console.log('✅ Login successful');
            window.location.href = '/dashboard.html';
        } catch (error) {
            console.error('Login failed:', error);
            if (errorDiv) {
                errorDiv.textContent = error.message.includes('Invalid') 
                    ? 'Invalid email or password' 
                    : error.message;
                errorDiv.style.display = 'block';
            }
            if (loginBtn) {
                loginBtn.disabled = false;
                loginBtn.innerHTML = '<span>Sign In</span><i class="fas fa-arrow-right"></i>';
            }
        }
    }
    
    // Signup page initialization
    function handleSignupPageInit() {
        const form = document.getElementById('signupForm');
        if (form) {
            form.addEventListener('submit', handleSignupSubmit);
        }
    }
    
    // Signup form submission
    async function handleSignupSubmit(e) {
        e.preventDefault();
        
        const name = document.getElementById('name')?.value.trim();
        const email = document.getElementById('email')?.value.trim();
        const password = document.getElementById('password')?.value;
        const confirmPassword = document.getElementById('confirmPassword')?.value;
        const signupBtn = document.getElementById('signupBtn');
        const errorDiv = document.getElementById('errorMessage');
        const successDiv = document.getElementById('successMessage');
        
        // Validation
        if (!name || !email || !password || !confirmPassword) {
            if (errorDiv) {
                errorDiv.textContent = 'Please fill in all fields';
                errorDiv.style.display = 'block';
            }
            return;
        }
        
        if (password !== confirmPassword) {
            if (errorDiv) {
                errorDiv.textContent = 'Passwords do not match';
                errorDiv.style.display = 'block';
            }
            return;
        }
        
        if (password.length < 6) {
            if (errorDiv) {
                errorDiv.textContent = 'Password must be at least 6 characters';
                errorDiv.style.display = 'block';
            }
            return;
        }
        
        if (signupBtn) {
            signupBtn.disabled = true;
            signupBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating account...';
        }
        
        try {
            await signup(email, password, name);
            console.log('✅ Signup successful');
            
            if (successDiv) {
                successDiv.textContent = 'Account created! Redirecting to login...';
                successDiv.style.display = 'block';
            }
            
            setTimeout(() => {
                window.location.href = '/index.html';
            }, 2000);
        } catch (error) {
            console.error('Signup failed:', error);
            if (errorDiv) {
                errorDiv.textContent = error.message || 'Signup failed. Please try again.';
                errorDiv.style.display = 'block';
            }
            if (signupBtn) {
                signupBtn.disabled = false;
                signupBtn.innerHTML = '<span>Create Account</span><i class="fas fa-user-plus"></i>';
            }
        }
    }
    
    // Public API
    return {
        initSupabase,
        isLoggedIn,
        getAccessToken,
        getSessionData,
        login,
        signup,
        logout,
        redirectToLogin
    };
})();

// Make logout globally available
window.logout = () => AuthManager.logout();
