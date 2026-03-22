// auth.js - Improved with better validation
(function() {
    console.log('Auth.js loaded');
    
    // Check if supabase is already available
    if (typeof window.supabase === 'undefined') {
        console.error('Supabase library not loaded!');
        return;
    }
    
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
            if (errorDiv) {
                errorDiv.textContent = 'Configuration error. Please contact support.';
                errorDiv.style.display = 'block';
            }
            return;
        }
        
        // Create client ONLY when needed
        const supabase = window.supabase.createClient(supabaseUrl, supabaseKey);
        
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;
            
            // Client-side validation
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
                    let errorMessage = error.message;
                    if (error.message.includes('Invalid login credentials')) {
                        errorMessage = 'Invalid email or password';
                    }
                    errorDiv.textContent = errorMessage;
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
            if (errorDiv) {
                errorDiv.textContent = 'Configuration error. Please contact support.';
                errorDiv.style.display = 'block';
            }
            return;
        }
        
        // Create client ONLY when needed
        const supabase = window.supabase.createClient(supabaseUrl, supabaseKey);
        
        // Add real-time validation
        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');
        const confirmInput = document.getElementById('confirmPassword');
        
        // Email validation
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
        
        // Password validation
        passwordInput.addEventListener('input', function() {
            const password = this.value;
            if (password && password.length < 6) {
                passwordInput.style.borderColor = '#ef476f';
                showFieldError('password', 'Password must be at least 6 characters');
            } else {
                passwordInput.style.borderColor = '#e2e8f0';
                hideFieldError('password');
            }
            
            // Also check confirm password if it has value
            if (confirmInput.value) {
                checkPasswordsMatch(passwordInput, confirmInput);
            }
        });
        
        confirmInput.addEventListener('input', function() {
            checkPasswordsMatch(passwordInput, confirmInput);
        });
        
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const name = document.getElementById('name').value.trim();
            const email = emailInput.value.trim();
            const password = passwordInput.value;
            const confirmPassword = confirmInput.value;
            
            // Clear previous errors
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
                
                // Success message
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
                field.parentNode.appendChild(errorSpan);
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
    
    function checkAuth() {
        console.log('Checking auth...');
        const user = localStorage.getItem('budget_user');
        
        if (!user && !window.location.pathname.includes('dashboard.html')) {
            window.location.href = '/index.html';
        }
    }
})();