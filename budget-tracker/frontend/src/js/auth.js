// auth.js - NO VARIABLE DECLARATIONS AT THE TOP
// Wait for everything to load
(function() {
    console.log('Auth.js loaded');
    
    // Check if supabase is already available
    if (typeof window.supabase === 'undefined') {
        console.error('Supabase library not loaded!');
        return;
    }
    
    // Use existing supabase - DON'T CREATE NEW VARIABLE
    // Just access it from window object
    
    // Initialize when DOM is ready
    document.addEventListener('DOMContentLoaded', function() {
        initializeAuth();
    });
    
    function initializeAuth() {
        const path = window.location.pathname;
        console.log('Current path:', path);
        
        if (path.includes('signup.html')) {
            initSignup();
        } else if (path === '/' || path.includes('index.html') || path.includes('login.html')) {
            initLogin();
        } else {
            checkAuth();
        }
    }
    
    function initLogin() {
        console.log('Initializing login...');
        const form = document.getElementById('loginForm');
        if (!form) return;
        
        const loginBtn = document.getElementById('loginBtn');
        const errorDiv = document.getElementById('errorMessage');
        
        // Get credentials from window.ENV
        const supabaseUrl = window.ENV?.SUPABASE_URL;
        const supabaseKey = window.ENV?.SUPABASE_ANON_KEY;
        
        if (!supabaseUrl || !supabaseKey) {
            console.error('Missing credentials');
            return;
        }
        
        // Create client ONLY when needed
        const supabase = window.supabase.createClient(supabaseUrl, supabaseKey);
        
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            
            loginBtn.disabled = true;
            loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';
            if (errorDiv) errorDiv.style.display = 'none';
            
            try {
                const { data, error } = await supabase.auth.signInWithPassword({
                    email,
                    password
                });
                
                if (error) throw error;
                
                // Store user info
                localStorage.setItem('budget_user', JSON.stringify({
                    id: data.user.id,
                    email: data.user.email,
                    name: data.user.user_metadata?.full_name || email.split('@')[0]
                }));
                
                window.location.href = '/dashboard.html';
                
            } catch (error) {
                console.error('Login error:', error);
                if (errorDiv) {
                    errorDiv.textContent = error.message;
                    errorDiv.style.display = 'block';
                }
            } finally {
                loginBtn.disabled = false;
                loginBtn.innerHTML = '<span>Sign In</span><i class="fas fa-arrow-right"></i>';
            }
        });
    }
    
    function initSignup() {
        console.log('Initializing signup...');
        const form = document.getElementById('signupForm');
        if (!form) return;
        
        const signupBtn = document.getElementById('signupBtn');
        const errorDiv = document.getElementById('errorMessage');
        const successDiv = document.getElementById('successMessage');
        
        // Get credentials
        const supabaseUrl = window.ENV?.SUPABASE_URL;
        const supabaseKey = window.ENV?.SUPABASE_ANON_KEY;
        
        if (!supabaseUrl || !supabaseKey) {
            console.error('Missing credentials');
            return;
        }
        
        // Create client ONLY when needed
        const supabase = window.supabase.createClient(supabaseUrl, supabaseKey);
        
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const name = document.getElementById('name').value;
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            
            if (password !== confirmPassword) {
                if (errorDiv) {
                    errorDiv.textContent = 'Passwords do not match';
                    errorDiv.style.display = 'block';
                }
                return;
            }
            
            signupBtn.disabled = true;
            signupBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating account...';
            if (errorDiv) errorDiv.style.display = 'none';
            if (successDiv) successDiv.style.display = 'none';
            
            try {
                const { data, error } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: { full_name: name }
                    }
                });
                
                if (error) throw error;
                
                if (successDiv) {
                    successDiv.textContent = 'Account created! You can now login.';
                    successDiv.style.display = 'block';
                }
                
                form.reset();
                
                setTimeout(() => {
                    window.location.href = '/index.html';
                }, 2000);
                
            } catch (error) {
                console.error('Signup error:', error);
                if (errorDiv) {
                    errorDiv.textContent = error.message;
                    errorDiv.style.display = 'block';
                }
            } finally {
                signupBtn.disabled = false;
                signupBtn.innerHTML = '<span>Create Account</span><i class="fas fa-user-plus"></i>';
            }
        });
    }
    
    function checkAuth() {
        console.log('Checking auth...');
        const user = localStorage.getItem('budget_user');
        
        if (!user && !window.location.pathname.includes('dashboard.html')) {
            window.location.href = '/index.html';
        }
    }
})();