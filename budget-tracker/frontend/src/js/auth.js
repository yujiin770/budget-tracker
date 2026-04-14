// auth.js - Complete working version with proper token refresh
(function() {
    console.log('Auth.js loaded');
    
    // Check if supabase is already available
    if (typeof window.supabase === 'undefined') {
        console.error('Supabase library not loaded!');
        return;
    }
    
    // Check if ENV is available
    if (typeof window.ENV === 'undefined') {
        console.error('ENV configuration not loaded!');
        return;
    }
    
    // Create a single Supabase client instance with persistence
    let supabaseClient = null;
    let refreshTimer = null;
    
    function getSupabaseClient() {
        if (!supabaseClient && window.ENV && window.supabase) {
            console.log('Creating Supabase client with persistence...');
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
            
            // Set up session refresh listener
            setupSessionRefresh();
        }
        return supabaseClient;
    }
    
    function setupSessionRefresh() {
        if (!supabaseClient) return;
        
        // Listen for auth state changes
        supabaseClient.auth.onAuthStateChange((event, session) => {
            console.log('Auth state changed:', event);
            
            if (event === 'TOKEN_REFRESHED') {
                console.log('✅ Token refreshed successfully');
                // Update user data in localStorage
                if (session) {
                    const userData = {
                        id: session.user.id,
                        email: session.user.email,
                        name: session.user.user_metadata?.full_name || session.user.email.split('@')[0],
                        lastRefreshed: new Date().toISOString()
                    };
                    localStorage.setItem('budget_user', JSON.stringify(userData));
                }
            } else if (event === 'SIGNED_OUT') {
                console.log('User signed out');
                localStorage.removeItem('budget_user');
                if (!window.location.pathname.includes('index.html') && 
                    !window.location.pathname.includes('signup.html')) {
                    window.location.href = '/index.html';
                }
            } else if (event === 'USER_UPDATED') {
                console.log('User updated');
            }
        });
        
        // Set up periodic token refresh check (every 5 minutes)
        if (refreshTimer) clearInterval(refreshTimer);
        refreshTimer = setInterval(async () => {
            try {
                const { data: { session } } = await supabaseClient.auth.getSession();
                if (session) {
                    const expiresAt = session.expires_at;
                    const now = Math.floor(Date.now() / 1000);
                    // If token expires in less than 10 minutes, refresh it
                    if (expiresAt && (expiresAt - now) < 600) {
                        console.log('Token expiring soon, refreshing...');
                        const { data, error } = await supabaseClient.auth.refreshSession();
                        if (error) {
                            console.error('Token refresh failed:', error);
                        } else if (data.session) {
                            console.log('Token refreshed successfully');
                        }
                    }
                }
            } catch (error) {
                console.error('Error checking token expiry:', error);
            }
        }, 300000); // Check every 5 minutes
    }
    
    // Initialize when DOM is ready
    document.addEventListener('DOMContentLoaded', function() {
        console.log('DOM loaded, initializing auth...');
        initializeAuth();
    });
    
    function initializeAuth() {
        const path = window.location.pathname;
        console.log('Current path:', path);
        
        // Check if we're on login/signup pages
        if (path.includes('signup.html')) {
            initSignup();
        } else if (path === '/' || path === '/index.html' || path.includes('login.html')) {
            initLogin();
        } else if (path.includes('dashboard.html')) {
            checkAuthAndLoad();
        } else {
            // For any other page, check auth
            checkAuthAndRedirect();
        }
    }
    
    function initLogin() {
        console.log('Initializing login...');
        const form = document.getElementById('loginForm');
        if (!form) {
            console.error('Login form not found');
            return;
        }
        
        const loginBtn = document.getElementById('loginBtn');
        const errorDiv = document.getElementById('errorMessage');
        
        const supabase = getSupabaseClient();
        
        if (!supabase) {
            console.error('Supabase client not initialized');
            if (errorDiv) {
                errorDiv.textContent = 'System error. Please refresh the page.';
                errorDiv.style.display = 'block';
            }
            return;
        }
        
        // Check if already logged in
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) {
                console.log('Already logged in, redirecting to dashboard...');
                window.location.href = '/dashboard.html';
            }
        });
        
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;
            
            if (!email || !password) {
                if (errorDiv) {
                    errorDiv.textContent = 'Please enter both email and password';
                    errorDiv.style.display = 'block';
                }
                return;
            }
            
            loginBtn.disabled = true;
            loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';
            if (errorDiv) errorDiv.style.display = 'none';
            
            try {
                const { data, error } = await supabase.auth.signInWithPassword({
                    email,
                    password
                });
                
                if (error) throw error;
                
                console.log('✅ Login successful:', data.user.email);
                console.log('Session access token:', data.session?.access_token?.substring(0, 20) + '...');
                
                // Get the fresh session to ensure token is valid
                const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
                
                if (sessionError) {
                    console.error('Error getting session:', sessionError);
                    throw sessionError;
                }
                
                if (!sessionData.session) {
                    throw new Error('No session returned after login');
                }
                
                // Store user info in localStorage with token
                const userData = {
                    id: data.user.id,
                    email: data.user.email,
                    name: data.user.user_metadata?.full_name || email.split('@')[0],
                    loginTime: new Date().toISOString(),
                    expiresAt: sessionData.session.expires_at,
                    accessToken: sessionData.session.access_token
                };
                localStorage.setItem('budget_user', JSON.stringify(userData));
                
                console.log('User data stored in localStorage');
                
                // Small delay to ensure storage is written
                setTimeout(() => {
                    console.log('Redirecting to dashboard...');
                    window.location.href = '/dashboard.html';
                }, 100);
                
            } catch (error) {
                console.error('Login error:', error);
                if (errorDiv) {
                    let errorMessage = error.message;
                    if (error.message.includes('Invalid login credentials')) {
                        errorMessage = 'Invalid email or password';
                    } else if (error.message.includes('Email not confirmed')) {
                        errorMessage = 'Please confirm your email before logging in';
                    }
                    errorDiv.textContent = errorMessage;
                    errorDiv.style.display = 'block';
                }
                loginBtn.disabled = false;
                loginBtn.innerHTML = '<span>Sign In</span><i class="fas fa-arrow-right"></i>';
            }
        });
    }
    
    function initSignup() {
        console.log('Initializing signup...');
        const form = document.getElementById('signupForm');
        if (!form) {
            console.error('Signup form not found');
            return;
        }
        
        const signupBtn = document.getElementById('signupBtn');
        const errorDiv = document.getElementById('errorMessage');
        const successDiv = document.getElementById('successMessage');
        
        const supabase = getSupabaseClient();
        
        if (!supabase) {
            console.error('Supabase client not initialized');
            if (errorDiv) {
                errorDiv.textContent = 'System error. Please refresh the page.';
                errorDiv.style.display = 'block';
            }
            return;
        }
        
        // Add real-time validation
        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');
        const confirmInput = document.getElementById('confirmPassword');
        
        // Email validation
        if (emailInput) {
            emailInput.addEventListener('input', function() {
                const email = this.value.trim();
                const isValid = isValidEmail(email);
                if (email && !isValid) {
                    emailInput.style.borderColor = '#ef476f';
                    showFieldError('email', 'Please enter a valid email address');
                } else {
                    emailInput.style.borderColor = '#e2e8f0';
                    hideFieldError('email');
                }
            });
        }
        
        // Password validation
        if (passwordInput) {
            passwordInput.addEventListener('input', function() {
                const password = this.value;
                if (password && password.length < 6) {
                    passwordInput.style.borderColor = '#ef476f';
                    showFieldError('password', 'Password must be at least 6 characters');
                } else {
                    passwordInput.style.borderColor = '#e2e8f0';
                    hideFieldError('password');
                }
                
                if (confirmInput && confirmInput.value) {
                    checkPasswordsMatch(passwordInput, confirmInput);
                }
            });
        }
        
        if (confirmInput) {
            confirmInput.addEventListener('input', function() {
                checkPasswordsMatch(passwordInput, confirmInput);
            });
        }
        
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const name = document.getElementById('name').value.trim();
            const email = emailInput.value.trim();
            const password = passwordInput.value;
            const confirmPassword = confirmInput.value;
            
            // Clear previous messages
            if (errorDiv) errorDiv.style.display = 'none';
            if (successDiv) successDiv.style.display = 'none';
            
            // Validation
            if (!name) {
                showError('Please enter your full name');
                return;
            }
            
            if (!email) {
                showError('Please enter your email address');
                return;
            }
            
            if (!isValidEmail(email)) {
                showError('Please enter a valid email address (e.g., name@example.com)');
                return;
            }
            
            if (!password) {
                showError('Please enter a password');
                return;
            }
            
            if (password.length < 6) {
                showError('Password must be at least 6 characters long');
                return;
            }
            
            if (password !== confirmPassword) {
                showError('Passwords do not match');
                return;
            }
            
            signupBtn.disabled = true;
            signupBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating account...';
            
            try {
                const { data, error } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: { 
                            full_name: name,
                            role: 'user'
                        }
                    }
                });
                
                if (error) throw error;
                
                console.log('✅ Signup successful for:', email);
                
                if (successDiv) {
                    successDiv.textContent = 'Account created successfully! Redirecting to login...';
                    successDiv.style.display = 'block';
                }
                
                form.reset();
                
                // Redirect after 2 seconds
                setTimeout(() => {
                    window.location.href = '/index.html';
                }, 2000);
                
            } catch (error) {
                console.error('Signup error:', error);
                
                let errorMessage = error.message;
                if (error.message.includes('email rate limit')) {
                    errorMessage = 'Too many attempts. Please wait a few minutes before trying again.';
                } else if (error.message.includes('Password should be at least 6 characters')) {
                    errorMessage = 'Password must be at least 6 characters long.';
                } else if (error.message.includes('email address is invalid')) {
                    errorMessage = 'Please enter a valid email address (e.g., name@example.com)';
                } else if (error.message.includes('already registered')) {
                    errorMessage = 'This email is already registered. Please login instead.';
                }
                
                showError(errorMessage);
            } finally {
                signupBtn.disabled = false;
                signupBtn.innerHTML = '<span>Create Account</span><i class="fas fa-user-plus"></i>';
            }
        });
        
        function checkPasswordsMatch(passwordField, confirmField) {
            if (confirmField.value && passwordField.value !== confirmField.value) {
                confirmField.style.borderColor = '#ef476f';
                showFieldError('confirmPassword', 'Passwords do not match');
            } else {
                confirmField.style.borderColor = '#e2e8f0';
                hideFieldError('confirmPassword');
            }
        }
        
        function showFieldError(fieldId, message) {
            let errorSpan = document.getElementById(`${fieldId}Error`);
            if (!errorSpan) {
                errorSpan = document.createElement('span');
                errorSpan.id = `${fieldId}Error`;
                errorSpan.style.cssText = `
                    display: block;
                    color: #ef476f;
                    font-size: 12px;
                    margin-top: 5px;
                `;
                const field = document.getElementById(fieldId);
                if (field && field.parentNode) {
                    field.parentNode.appendChild(errorSpan);
                }
            }
            errorSpan.textContent = message;
            errorSpan.style.display = 'block';
        }
        
        function hideFieldError(fieldId) {
            const errorSpan = document.getElementById(`${fieldId}Error`);
            if (errorSpan) {
                errorSpan.style.display = 'none';
            }
        }
        
        function showError(message) {
            if (errorDiv) {
                errorDiv.textContent = message;
                errorDiv.style.display = 'block';
            }
        }
        
        function isValidEmail(email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            return emailRegex.test(email);
        }
    }
    
    async function checkAuthAndLoad() {
        console.log('Checking authentication for dashboard...');
        
        const supabase = getSupabaseClient();
        
        if (!supabase) {
            console.error('Supabase client not initialized');
            window.location.href = '/index.html';
            return;
        }
        
        try {
            // Wait a bit for Supabase to restore session from localStorage
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // Check if we have a session
            const { data: { session }, error } = await supabase.auth.getSession();
            
            if (error) {
                console.error('Session error:', error);
                // Fall back to checking localStorage
                const localUser = localStorage.getItem('budget_user');
                if (!localUser) {
                    window.location.href = '/index.html';
                    return;
                }
                console.log('Using localStorage fallback for user data');
            }
            
            if (!session) {
                console.log('No active Supabase session found');
                // Fall back to checking localStorage - user data should still be valid
                const localUser = localStorage.getItem('budget_user');
                if (!localUser) {
                    window.location.href = '/index.html';
                    return;
                }
                console.log('Using localStorage fallback for user data');
                const userData = JSON.parse(localUser);
                
                // Display user info in sidebar
                const userNameSpan = document.getElementById('userName');
                const userEmailSpan = document.getElementById('userEmail');
                const userRoleSpan = document.getElementById('userRole');
                
                if (userNameSpan) userNameSpan.textContent = userData.name;
                if (userEmailSpan) userEmailSpan.textContent = userData.email;
                if (userRoleSpan) userRoleSpan.textContent = `Role: ${userData.role || 'user'}`;
                
                console.log('Dashboard ready with fallback auth');
                return;
            }
            
            console.log('✅ Active session found for:', session.user.email);
            console.log('Token expires at:', new Date(session.expires_at * 1000).toLocaleString());
            
            // Update localStorage with latest user info
            const userData = {
                id: session.user.id,
                email: session.user.email,
                name: session.user.user_metadata?.full_name || session.user.email.split('@')[0],
                loginTime: new Date().toISOString(),
                expiresAt: session.expires_at
            };
            localStorage.setItem('budget_user', JSON.stringify(userData));
            
            // Display user info in sidebar
            const userNameSpan = document.getElementById('userName');
            const userEmailSpan = document.getElementById('userEmail');
            const userRoleSpan = document.getElementById('userRole');
            
            if (userNameSpan) userNameSpan.textContent = userData.name;
            if (userEmailSpan) userEmailSpan.textContent = userData.email;
            if (userRoleSpan) userRoleSpan.textContent = `Role: ${userData.role || 'user'}`;
            
            console.log('Dashboard ready, user authenticated');
            
        } catch (error) {
            console.error('Auth check error:', error);
            // Fall back to localStorage
            const localUser = localStorage.getItem('budget_user');
            if (!localUser) {
                window.location.href = '/index.html';
                return;
            }
            console.log('Error checking session, using localStorage fallback');
        }
    }
    
    async function checkAuthAndRedirect() {
        console.log('Checking authentication...');
        
        const supabase = getSupabaseClient();
        
        if (!supabase) {
            return;
        }
        
        try {
            const { data: { session } } = await supabase.auth.getSession();
            
            if (!session) {
                console.log('No session, redirecting to login');
                window.location.href = '/index.html';
            }
        } catch (error) {
            console.error('Auth check error:', error);
        }
    }
    
    // Make logout function globally available
    window.logout = async function() {
        console.log('Logging out...');
        
        const supabase = getSupabaseClient();
        
        if (supabase) {
            try {
                await supabase.auth.signOut();
                console.log('Signed out from Supabase');
            } catch (error) {
                console.error('Sign out error:', error);
            }
        }
        
        // Clear local storage
        localStorage.removeItem('budget_user');
        
        // Clear refresh timer
        if (refreshTimer) {
            clearInterval(refreshTimer);
            refreshTimer = null;
        }
        
        // Redirect to login
        window.location.href = '/index.html';
    };
    
    // Signal that auth initialization is complete
    window.authInitialized = true;
    console.log('✅ Auth module fully initialized');
    
    // Export for use in other files (if needed)
    window.Auth = {
        getSupabaseClient,
        logout: window.logout
    };
})();