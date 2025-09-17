class MenuApp {
    constructor() {
        this.loadingEl = document.getElementById('loading');
        this.errorEl = document.getElementById('error');
        this.menuContainerEl = document.getElementById('menuContainer');
        this.menuContentEl = document.getElementById('menuContent');
        this.lastUpdatedEl = document.getElementById('lastUpdated');
        this.refreshBtn = document.getElementById('refreshBtn');
        this.retryBtn = document.getElementById('retryBtn');
        this.errorMessageEl = document.getElementById('errorMessage');
        
        // Auth elements
        this.loginForm = document.getElementById('loginForm');
        this.registerForm = document.getElementById('registerForm');
        this.userInfo = document.getElementById('userInfo');
        this.userDisplayName = document.getElementById('userDisplayName');
        
        // Auth state
        this.currentUser = null;
        this.authToken = localStorage.getItem('authToken');
        
        // Check if we're on the landing page
        this.isLandingPage = window.location.pathname.includes('/landing');
        
        // Check if no dining hall is selected, redirect to landing page
        const selectedDiningHall = localStorage.getItem('selectedDiningHall');
        if (!selectedDiningHall && !this.isLandingPage) {
            window.location.href = '/landing';
            return;
        }
        
        // Set the correct dining hall title immediately (only if not on landing page)
        if (!this.isLandingPage) {
            this.updateDiningHallTitle(selectedDiningHall);
        }
        
        this.init().catch(console.error);
    }
    
    updateDiningHallTitle(diningHallId) {
        const defaultTitles = {
            'c4': '🏢 C4 Dining Hall Menu',
            'appalachian': '🏔️ Appalachian Dining Hall Menu',
            'hinman': '🏠 Hinman Dining Hall Menu',
            'ciw': '🌲 CIW Dining Hall Menu',
            'kosher': '✡️ Kosher Korner Menu'
        };
        
        const headerTitle = document.querySelector('.header h1');
        if (headerTitle) {
            headerTitle.innerHTML = defaultTitles[diningHallId] || '🍽️ Dining Hall Menu';
        }
    }
    
    async init() {
        // Only add menu-related event listeners if not on landing page
        if (!this.isLandingPage) {
            if (this.refreshBtn) this.refreshBtn.addEventListener('click', () => this.loadMenu(true));
            if (this.retryBtn) this.retryBtn.addEventListener('click', () => this.loadMenu());
        }
        
        // Auth event listeners (works on both pages)
        this.setupAuthListeners();
        
        // Check if user is already logged in
        if (this.authToken) {
            await this.checkAuthStatus();
        }
        
        // Load menu after auth status is confirmed (only if not on landing page)
        if (!this.isLandingPage) {
            this.loadMenu();
        }
        
        // Setup scroll fade effect (works on both pages)
        this.setupScrollFade();
        
        // Setup subscription functionality (works on both pages)
        this.setupSubscriptionListeners();
        
        // Update subscription UI after a short delay to ensure DOM is ready
        setTimeout(() => {
            this.updateSubscriptionUI();
        }, 100);
    }
    
    setupScrollFade() {
        let lastScrollTop = 0;
        const header = document.querySelector('.top-auth-section');
        
        if (!header) return;
        
        window.addEventListener('scroll', function() {
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            
            if (scrollTop > lastScrollTop && scrollTop > 100) {
                // Scrolling down - fade out
                header.style.opacity = '0';
                header.style.transform = 'translateY(-100%)';
                header.style.transition = 'all 0.3s ease';
            } else {
                // Scrolling up - fade in
                header.style.opacity = '1';
                header.style.transform = 'translateY(0)';
                header.style.transition = 'all 0.3s ease';
            }
            
            lastScrollTop = scrollTop;
        });
    }
    
    setupSubscriptionListeners() {
        const subscribeBtn = document.getElementById('subscribeBtn');
        const testEmailBtn = document.getElementById('testEmailBtn');
        const subscriptionDiningHall = document.getElementById('subscriptionDiningHall');
        const scrollToLoginBtn = document.getElementById('scrollToLoginBtn');
        
        if (subscribeBtn && subscriptionDiningHall) {
            subscribeBtn.addEventListener('click', () => this.handleSubscription());
            
            // Allow Enter key to submit
            subscriptionDiningHall.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.handleSubscription();
            });
        }
        
        
        // Setup custom dropdown
        this.setupCustomDropdown();
        
        // Setup popup
        this.setupPopup();
        
        if (scrollToLoginBtn) {
            scrollToLoginBtn.addEventListener('click', () => {
                // Scroll to the top auth section
                const topAuthSection = document.querySelector('.top-auth-section');
                if (topAuthSection) {
                    topAuthSection.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        }
    }
    
    async handleSubscription() {
        if (!this.currentUser) {
            this.showPopup('Login Required', 'Please log in to subscribe to email updates.');
            return;
        }
        
        const diningHall = document.getElementById('subscriptionDiningHall').value;
        const subscribeBtn = document.getElementById('subscribeBtn');
        
        if (!diningHall) {
            this.showPopup('Selection Required', 'Please select a dining hall.');
            return;
        }
        
        try {
            subscribeBtn.disabled = true;
            subscribeBtn.innerHTML = 'Subscribing...';
            
            const response = await fetch('/api/subscribe', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.authToken}`
                },
                body: JSON.stringify({ 
                    email: this.currentUser.email, 
                    diningHall 
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.showPopup('Success!', data.message);
                // Clear form
                document.getElementById('subscriptionDiningHall').value = '';
                // Reset dropdown display
                const dropdownSelected = document.getElementById('dropdownSelected');
                if (dropdownSelected) {
                    dropdownSelected.querySelector('.selected-text').textContent = 'Select a dining hall';
                }
            } else {
                this.showPopup('Error', data.error);
            }
        } catch (error) {
            console.error('Subscription error:', error);
            this.showPopup('Error', 'Failed to subscribe. Please try again.');
        } finally {
            subscribeBtn.disabled = false;
            subscribeBtn.innerHTML = 'Subscribe to Daily Updates';
        }
    }
    
    
    setupCustomDropdown() {
        const dropdownSelected = document.getElementById('dropdownSelected');
        const dropdownOptions = document.getElementById('dropdownOptions');
        const hiddenInput = document.getElementById('subscriptionDiningHall');
        const options = document.querySelectorAll('.dropdown-option');
        
        if (!dropdownSelected || !dropdownOptions || !hiddenInput) return;
        
        // Toggle dropdown
        dropdownSelected.addEventListener('click', () => {
            dropdownSelected.classList.toggle('active');
            dropdownOptions.classList.toggle('active');
        });
        
        // Handle option selection
        options.forEach(option => {
            option.addEventListener('click', () => {
                const value = option.getAttribute('data-value');
                const icon = option.querySelector('.option-icon').textContent;
                const text = option.querySelector('.option-text').textContent;
                
                // Update selected display
                dropdownSelected.querySelector('.selected-text').textContent = `${icon} ${text}`;
                
                // Update hidden input
                hiddenInput.value = value;
                
                // Close dropdown
                dropdownSelected.classList.remove('active');
                dropdownOptions.classList.remove('active');
                
                // Add selection animation
                dropdownSelected.style.transform = 'scale(1.02)';
                setTimeout(() => {
                    dropdownSelected.style.transform = '';
                }, 200);
            });
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.custom-dropdown')) {
                dropdownSelected.classList.remove('active');
                dropdownOptions.classList.remove('active');
            }
        });
    }
    
    setupPopup() {
        const popupOverlay = document.getElementById('popupOverlay');
        const popupClose = document.getElementById('popupClose');
        const popupOk = document.getElementById('popupOk');
        
        if (popupClose) {
            popupClose.addEventListener('click', () => this.hidePopup());
        }
        
        if (popupOk) {
            popupOk.addEventListener('click', () => this.hidePopup());
        }
        
        if (popupOverlay) {
            popupOverlay.addEventListener('click', (e) => {
                if (e.target === popupOverlay) {
                    this.hidePopup();
                }
            });
        }
    }
    
    showPopup(title, message) {
        const popupOverlay = document.getElementById('popupOverlay');
        const popupTitle = document.getElementById('popupTitle');
        const popupMessage = document.getElementById('popupMessage');
        
        if (popupTitle) popupTitle.textContent = title;
        if (popupMessage) popupMessage.textContent = message;
        if (popupOverlay) popupOverlay.classList.add('active');
    }
    
    hidePopup() {
        const popupOverlay = document.getElementById('popupOverlay');
        if (popupOverlay) popupOverlay.classList.remove('active');
    }
    
    showSubscriptionMessage(message, type) {
        const subscriptionMessage = document.getElementById('subscriptionMessage');
        if (subscriptionMessage) {
            subscriptionMessage.textContent = message;
            subscriptionMessage.className = `subscription-message ${type}`;
            subscriptionMessage.style.display = 'block';
            
            // Auto-hide after 5 seconds
            setTimeout(() => {
                subscriptionMessage.style.display = 'none';
            }, 5000);
        }
    }
    
    updateSubscriptionUI() {
        const loginRequiredMessage = document.getElementById('loginRequiredMessage');
        const subscriptionFormContainer = document.getElementById('subscriptionFormContainer');
        const userEmailDisplay = document.getElementById('userEmailDisplay');
        
        // Only update if elements exist (i.e., we're on the landing page)
        if (loginRequiredMessage && subscriptionFormContainer) {
            if (this.currentUser) {
                // User is logged in - show subscription form
                loginRequiredMessage.style.display = 'none';
                subscriptionFormContainer.style.display = 'block';
                
                // Trigger animation
                setTimeout(() => {
                    subscriptionFormContainer.classList.add('visible');
                }, 100);
                
                if (userEmailDisplay) {
                    userEmailDisplay.textContent = this.currentUser.email;
                }
            } else {
                // User is not logged in - show login required message
                loginRequiredMessage.style.display = 'block';
                subscriptionFormContainer.style.display = 'none';
                subscriptionFormContainer.classList.remove('visible');
            }
        }
    }
    
    setupAuthListeners() {
        // Login form
        // Authentication event listeners (both old and new elements)
        // Old login elements
        const loginBtn = document.getElementById('loginBtn');
        const registerBtn = document.getElementById('registerBtn');
        const topLoginBtn = document.getElementById('topLoginBtn');
        const topRegisterBtn = document.getElementById('topRegisterBtn');
        
        if (loginBtn) {
            loginBtn.addEventListener('click', () => this.handleLogin());
            document.getElementById('loginPassword').addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.handleLogin();
            });
        }
        
        if (registerBtn) {
            registerBtn.addEventListener('click', () => this.handleRegister());
            document.getElementById('registerPassword').addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.handleRegister();
            });
        }
        
        // New top login elements
        if (topLoginBtn) {
            topLoginBtn.addEventListener('click', () => this.handleTopLogin());
            document.getElementById('topLoginPassword').addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.handleTopLogin();
            });
        }
        
        if (topRegisterBtn) {
            topRegisterBtn.addEventListener('click', () => this.handleTopRegister());
            document.getElementById('topRegisterPassword').addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.handleTopRegister();
            });
        }
        
        // Form switching (old elements)
        const showRegister = document.getElementById('showRegister');
        const showLogin = document.getElementById('showLogin');
        const logoutBtn = document.getElementById('logoutBtn');
        
        if (showRegister) {
            showRegister.addEventListener('click', (e) => {
                e.preventDefault();
                this.showRegisterForm();
            });
        }
        
        if (showLogin) {
            showLogin.addEventListener('click', (e) => {
                e.preventDefault();
                this.showLoginForm();
            });
        }
        
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.handleLogout());
        }
        
        // Form switching (top elements)
        const topShowRegister = document.getElementById('topShowRegister');
        const topShowLogin = document.getElementById('topShowLogin');
        const topLogoutBtn = document.getElementById('topLogoutBtn');
        
        if (topShowRegister) {
            topShowRegister.addEventListener('click', (e) => {
                e.preventDefault();
                this.showRegisterForm();
            });
        }
        
        if (topShowLogin) {
            topShowLogin.addEventListener('click', (e) => {
                e.preventDefault();
                this.showLoginForm();
            });
        }
        
        if (topLogoutBtn) {
            topLogoutBtn.addEventListener('click', () => this.handleLogout());
        }
        
        // Back to dining halls button
        const backBtn = document.getElementById('backToDiningHalls');
        if (backBtn) {
            backBtn.addEventListener('click', () => {
                localStorage.removeItem('selectedDiningHall');
                window.location.href = '/landing';
            });
        }
    }
    
    async checkAuthStatus() {
        try {
            console.log('Checking auth status with token:', this.authToken ? 'present' : 'missing');
            const response = await fetch('/api/auth/me', {
                headers: {
                    'Authorization': `Bearer ${this.authToken}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                this.currentUser = data.user;
                console.log('Auth successful, user:', this.currentUser);
                this.updateAuthDisplay();
            } else {
                console.log('Auth failed, clearing auth');
                this.clearAuth();
            }
        } catch (error) {
            console.error('Auth check failed:', error);
            this.clearAuth();
        }
    }
    
    async handleLogin() {
        const username = document.getElementById('loginUsername').value;
        const password = document.getElementById('loginPassword').value;
        
        if (!username || !password) {
            this.showAuthError('Please enter both username and password');
            return;
        }
        
        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.authToken = data.token;
                this.currentUser = data.user;
                localStorage.setItem('authToken', this.authToken);
                this.updateAuthDisplay();
                this.clearAuthForms();
                this.showAuthSuccess(`Welcome back, ${data.user.username}!`);
                this.loadMenu(false); // Reload menu to show ratings/comments (use cache)
            } else {
                this.showAuthError(data.message);
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showAuthError('Login failed. Please try again.');
        }
    }
    
    async handleRegister() {
        const username = document.getElementById('registerUsername').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;
        
        if (!username || !email || !password) {
            this.showAuthError('Please fill in all fields');
            return;
        }
        
        if (password.length < 6) {
            this.showAuthError('Password must be at least 6 characters');
            return;
        }
        
        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, email, password })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.authToken = data.token;
                this.currentUser = data.user;
                localStorage.setItem('authToken', this.authToken);
                this.updateAuthDisplay();
                this.clearAuthForms();
                this.showAuthSuccess(`Account created successfully! Welcome, ${data.user.username}!`);
                this.loadMenu(false); // Reload menu to show ratings/comments (use cache)
            } else {
                this.showAuthError(data.message);
            }
        } catch (error) {
            console.error('Registration error:', error);
            this.showAuthError('Registration failed. Please try again.');
        }
    }
    
    // Top login handlers
    async handleTopLogin() {
        const username = document.getElementById('topLoginUsername').value;
        const password = document.getElementById('topLoginPassword').value;
        
        if (!username || !password) {
            this.showAuthError('Please enter both username and password');
            return;
        }
        
        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.authToken = data.token;
                this.currentUser = data.user;
                localStorage.setItem('authToken', data.token);
                this.updateAuthDisplay();
                this.clearTopAuthForms();
                this.showAuthSuccess(`Welcome back, ${data.user.username}!`);
                this.loadMenu(false); // Reload menu to show ratings/comments (use cache)
            } else {
                this.showAuthError(data.message);
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showAuthError('Login failed. Please try again.');
        }
    }
    
    async handleTopRegister() {
        const username = document.getElementById('topRegisterUsername').value;
        const email = document.getElementById('topRegisterEmail').value;
        const password = document.getElementById('topRegisterPassword').value;
        
        if (!username || !email || !password) {
            this.showAuthError('Please fill in all fields');
            return;
        }
        
        if (!email.includes('@binghamton.edu')) {
            this.showAuthError('Please use a @binghamton.edu email address');
            return;
        }
        
        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, email, password })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.clearTopAuthForms();
                this.showAuthSuccess(`Account created successfully! Welcome, ${data.user.username}!`);
                this.loadMenu(false); // Reload menu to show ratings/comments (use cache)
            } else {
                this.showAuthError(data.message);
            }
        } catch (error) {
            console.error('Registration error:', error);
            this.showAuthError('Registration failed. Please try again.');
        }
    }

    handleLogout() {
        this.clearAuth();
        this.loadMenu(false); // Reload menu without user data (use cache)
    }
    
    clearAuth() {
        this.authToken = null;
        this.currentUser = null;
        localStorage.removeItem('authToken');
        this.showLoginForm();
    }
    
    showLoginForm() {
        if (this.loginForm) this.loginForm.style.display = 'block';
        if (this.registerForm) this.registerForm.style.display = 'none';
        if (this.userInfo) this.userInfo.style.display = 'none';
        
        // Update top auth elements
        const topLoginForm = document.getElementById('topLoginForm');
        const topRegisterForm = document.getElementById('topRegisterForm');
        const topUserInfo = document.getElementById('topUserInfo');
        
        if (topLoginForm) topLoginForm.style.display = 'block';
        if (topRegisterForm) topRegisterForm.style.display = 'none';
        if (topUserInfo) topUserInfo.style.display = 'none';
        
        // Update subscription UI
        this.updateSubscriptionUI();
    }
    
    showRegisterForm() {
        if (this.loginForm) this.loginForm.style.display = 'none';
        if (this.registerForm) this.registerForm.style.display = 'block';
        if (this.userInfo) this.userInfo.style.display = 'none';
        
        // Update top auth elements
        const topLoginForm = document.getElementById('topLoginForm');
        const topRegisterForm = document.getElementById('topRegisterForm');
        const topUserInfo = document.getElementById('topUserInfo');
        
        if (topLoginForm) topLoginForm.style.display = 'none';
        if (topRegisterForm) topRegisterForm.style.display = 'block';
        if (topUserInfo) topUserInfo.style.display = 'none';
        
        // Update subscription UI
        this.updateSubscriptionUI();
    }
    
    showUserInfo() {
        if (this.loginForm) this.loginForm.style.display = 'none';
        if (this.registerForm) this.registerForm.style.display = 'none';
        if (this.userInfo) this.userInfo.style.display = 'block';
        if (this.userDisplayName) this.userDisplayName.textContent = this.currentUser.username;
    }
    
    updateAuthDisplay() {
        // Update old auth elements
        this.showUserInfo();
        
        // Update new top auth elements
        const topLoginForm = document.getElementById('topLoginForm');
        const topRegisterForm = document.getElementById('topRegisterForm');
        const topUserInfo = document.getElementById('topUserInfo');
        const topUserDisplayName = document.getElementById('topUserDisplayName');
        
        if (topLoginForm) topLoginForm.style.display = 'none';
        if (topRegisterForm) topRegisterForm.style.display = 'none';
        if (topUserInfo) topUserInfo.style.display = 'block';
        if (topUserDisplayName) topUserDisplayName.textContent = this.currentUser.username;
        
        // Update subscription UI
        this.updateSubscriptionUI();
    }
    
    clearAuthForms() {
        document.getElementById('loginUsername').value = '';
        document.getElementById('loginPassword').value = '';
        document.getElementById('registerUsername').value = '';
        document.getElementById('registerEmail').value = '';
        document.getElementById('registerPassword').value = '';
    }
    
    clearTopAuthForms() {
        const topLoginUsername = document.getElementById('topLoginUsername');
        const topLoginPassword = document.getElementById('topLoginPassword');
        const topRegisterUsername = document.getElementById('topRegisterUsername');
        const topRegisterEmail = document.getElementById('topRegisterEmail');
        const topRegisterPassword = document.getElementById('topRegisterPassword');
        
        if (topLoginUsername) topLoginUsername.value = '';
        if (topLoginPassword) topLoginPassword.value = '';
        if (topRegisterUsername) topRegisterUsername.value = '';
        if (topRegisterEmail) topRegisterEmail.value = '';
        if (topRegisterPassword) topRegisterPassword.value = '';
    }
    
    showAuthError(message) {
        // Remove any existing error messages
        this.clearMessages();
        
        // Create error message element
        const errorEl = document.createElement('div');
        errorEl.className = 'error-message';
        errorEl.textContent = message;
        
        // Insert error message at the top of the auth section
        const authSection = document.querySelector('.auth-section');
        if (authSection) {
            authSection.insertBefore(errorEl, authSection.firstChild);
            
            // Auto-remove after 5 seconds
            setTimeout(() => {
                if (errorEl.parentNode) {
                    errorEl.remove();
                }
            }, 5000);
        }
    }
    
    showAuthSuccess(message) {
        // Remove any existing messages
        this.clearMessages();
        
        // Create success message element
        const successEl = document.createElement('div');
        successEl.className = 'success-message';
        successEl.textContent = message;
        
        // Insert success message at the top of the auth section
        const authSection = document.querySelector('.auth-section');
        if (authSection) {
            authSection.insertBefore(successEl, authSection.firstChild);
            
            // Auto-remove after 3 seconds
            setTimeout(() => {
                if (successEl.parentNode) {
                    successEl.remove();
                }
            }, 3000);
        }
    }
    
    clearMessages() {
        const authSection = document.querySelector('.auth-section');
        if (authSection) {
            const existingMessages = authSection.querySelectorAll('.error-message, .success-message');
            existingMessages.forEach(msg => msg.remove());
        }
    }
    
    async loadMenu(forceRefresh = false) {
        const selectedDiningHall = localStorage.getItem('selectedDiningHall') || 'c4';
        console.log('Loading menu for', selectedDiningHall, 'forceRefresh:', forceRefresh, 'currentUser:', this.currentUser ? 'logged in' : 'not logged in');
        this.showLoading();
        
        try {
            const url = forceRefresh ? `/api/menu/${selectedDiningHall}/refresh` : `/api/menu/${selectedDiningHall}`;
            const method = forceRefresh ? 'POST' : 'GET';
            
            const response = await fetch(url, { method });
            const data = await response.json();
            
            if (data.success) {
                this.displayMenu(data.data, data.timestamp, data.cached, data.diningHall);
            } else {
                throw new Error(data.message || 'Failed to load menu');
            }
        } catch (error) {
            console.error('Error loading menu:', error);
            this.showError(error.message);
        }
    }
    
    showLoading() {
        this.loadingEl.style.display = 'block';
        this.errorEl.style.display = 'none';
        this.menuContainerEl.style.display = 'none';
        this.refreshBtn.classList.add('loading');
    }
    
    showError(message) {
        this.loadingEl.style.display = 'none';
        this.errorEl.style.display = 'block';
        this.menuContainerEl.style.display = 'none';
        this.refreshBtn.classList.remove('loading');
        this.errorMessageEl.textContent = message;
    }
    
    displayMenu(menuData, timestamp, cached = false, diningHall = null) {
        this.loadingEl.style.display = 'none';
        this.errorEl.style.display = 'none';
        this.menuContainerEl.style.display = 'block';
        this.refreshBtn.classList.remove('loading');
        
        // Update header with dining hall info
        if (diningHall) {
            const headerTitle = document.querySelector('.header h1');
            if (headerTitle) {
                headerTitle.innerHTML = `${diningHall.icon} ${diningHall.name} Menu`;
            }
        } else {
            // Fallback to default title if no dining hall info
            const headerTitle = document.querySelector('.header h1');
            if (headerTitle) {
                const selectedDiningHall = localStorage.getItem('selectedDiningHall') || 'c4';
                const defaultTitles = {
                    'c4': '🏢 C4 Dining Hall Menu',
                    'appalachian': '🏔️ Appalachian Dining Hall Menu',
                    'hinman': '🏠 Hinman Dining Hall Menu',
                    'ciw': '🌲 CIW Dining Hall Menu',
                    'kosher': '✡️ Kosher Korner Menu'
                };
                headerTitle.innerHTML = defaultTitles[selectedDiningHall] || '🍽️ Dining Hall Menu';
            }
        }
        
        // Update timestamp with cache status
        const date = new Date(timestamp);
        const cacheStatus = cached ? ' (cached)' : ' (fresh)';
        this.lastUpdatedEl.textContent = date.toLocaleString() + cacheStatus;
        
        // Clear previous content
        this.menuContentEl.innerHTML = '';
        
        // Define meal sections with icons
        const mealSections = {
            'BREAKFAST': { icon: '🌅', title: 'Breakfast' },
            'MORNING BREAK': { icon: '☕', title: 'Morning Break' },
            'LUNCH': { icon: '🍽️', title: 'Lunch' },
            'AFTERNOON SNACK': { icon: '🍎', title: 'Afternoon Snack' },
            'DINNER': { icon: '🌙', title: 'Dinner' },
            'GENERAL': { icon: '🍴', title: 'General Items' },
            'NOTE': { icon: 'ℹ️', title: 'Important Note' }
        };
        
        // Check if we have any menu data
        if (!menuData || Object.keys(menuData).length === 0) {
            this.menuContentEl.innerHTML = `
                <div class="empty-section">
                    <h3>No menu items found</h3>
                    <p>The menu might not be available at this time. Please try again later.</p>
                </div>
            `;
            return;
        }
        
        // Display each meal section
        Object.keys(mealSections).forEach(sectionKey => {
            if (menuData[sectionKey] && menuData[sectionKey].length > 0) {
                const section = mealSections[sectionKey];
                const sectionEl = this.createMealSection(section, menuData[sectionKey]);
                this.menuContentEl.appendChild(sectionEl);
            }
        });
        
        // Display any other sections that might exist
        Object.keys(menuData).forEach(sectionKey => {
            if (!mealSections[sectionKey] && menuData[sectionKey].length > 0) {
                const section = { icon: '🍴', title: sectionKey };
                const sectionEl = this.createMealSection(section, menuData[sectionKey]);
                this.menuContentEl.appendChild(sectionEl);
            }
        });
        
        // If no sections were displayed, show a message
        if (this.menuContentEl.children.length === 0) {
            this.menuContentEl.innerHTML = `
                <div class="empty-section">
                    <h3>Menu items found but couldn't be categorized</h3>
                    <p>Please check the official website for the complete menu.</p>
                </div>
            `;
        }
    }
    
    createMealSection(section, items) {
        const sectionEl = document.createElement('div');
        sectionEl.className = 'meal-section';
        
        const titleEl = document.createElement('h2');
        titleEl.className = 'meal-title';
        titleEl.innerHTML = `
            <span class="meal-icon">${section.icon}</span>
            ${section.title}
            <span class="dropdown-arrow">▼</span>
        `;
        
        const itemsEl = document.createElement('div');
        itemsEl.className = 'menu-items';
        
        // Check if items have rating/comment data (new format) or are just strings (old format)
        const hasRatingData = items.length > 0 && typeof items[0] === 'object' && items[0].name;
        
        if (hasRatingData) {
            // New format with ratings and comments - group by food type first
            const groupedItems = this.groupItemsByType(items.map(item => item.name));
            
            // Define which food types should be in dropdowns (recurring across meals)
            const dropdownFoodTypes = ['Pizza', 'Soup', 'Salad'];
            
            // Create dropdowns for recurring food types
            dropdownFoodTypes.forEach(foodType => {
                if (groupedItems[foodType] && groupedItems[foodType].length > 0) {
                    // Find the full item objects for this food type
                    const foodTypeItems = items.filter(item => groupedItems[foodType].includes(item.name));
                    const dropdownEl = this.createFoodTypeDropdownWithRatings(foodType, foodTypeItems);
                    itemsEl.appendChild(dropdownEl);
                }
            });
            
            // Display other food types as individual cards (not in dropdowns)
            Object.keys(groupedItems).forEach(foodType => {
                if (!dropdownFoodTypes.includes(foodType) && groupedItems[foodType].length > 0) {
                    const foodTypeItems = items.filter(item => groupedItems[foodType].includes(item.name));
                    foodTypeItems.forEach(item => {
                        const itemEl = this.createFoodItemCard(item);
                        itemsEl.appendChild(itemEl);
                    });
                }
            });
        } else {
            // Old format - just food names
            const uniqueItems = [...new Set(items)].filter(item => 
                item && item.trim().length > 0 && item.length < 100
            );
            
            if (uniqueItems.length === 0) {
                const emptyEl = document.createElement('div');
                emptyEl.className = 'empty-section';
                emptyEl.textContent = 'No items available for this meal';
                itemsEl.appendChild(emptyEl);
            } else {
                // Group items by food type
                const groupedItems = this.groupItemsByType(uniqueItems);
                
                // Define which food types should be in dropdowns (recurring across meals)
                const dropdownFoodTypes = ['Pizza', 'Soup', 'Salad'];
                
                // Create dropdowns for recurring food types
                dropdownFoodTypes.forEach(foodType => {
                    if (groupedItems[foodType] && groupedItems[foodType].length > 0) {
                        const dropdownEl = this.createFoodTypeDropdown(foodType, groupedItems[foodType]);
                        itemsEl.appendChild(dropdownEl);
                    }
                });
                
                // Display other food types as regular items (not in dropdowns)
                Object.keys(groupedItems).forEach(foodType => {
                    if (!dropdownFoodTypes.includes(foodType) && groupedItems[foodType].length > 0) {
                        groupedItems[foodType].forEach(item => {
                            const itemEl = document.createElement('div');
                            itemEl.className = section.title === 'Important Note' ? 'menu-item note-item' : 'menu-item';
                            itemEl.innerHTML = `<div class="menu-item-text">${this.escapeHtml(item)}</div>`;
                            itemsEl.appendChild(itemEl);
                        });
                    }
                });
            }
        }
        
        sectionEl.appendChild(titleEl);
        sectionEl.appendChild(itemsEl);
        
        // Add click handler for dropdown
        titleEl.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = itemsEl.classList.contains('show');
            
            // Close all other sections
            document.querySelectorAll('.menu-items').forEach(el => {
                if (el !== itemsEl) {
                    el.classList.remove('show');
                    el.style.maxHeight = null;
                }
            });
            
            // Toggle current section
            if (isOpen) {
                itemsEl.classList.remove('show');
                itemsEl.style.maxHeight = null;
                titleEl.querySelector('.dropdown-arrow').textContent = '▼';
            } else {
                itemsEl.classList.add('show');
                itemsEl.style.maxHeight = itemsEl.scrollHeight + 'px';
                titleEl.querySelector('.dropdown-arrow').textContent = '▲';
            }
        });
        
        return sectionEl;
    }
    
    createFoodItemCard(item) {
        const cardEl = document.createElement('div');
        cardEl.className = 'food-item-card';
        
        const headerEl = document.createElement('div');
        headerEl.className = 'food-item-header';
        
        const nameEl = document.createElement('div');
        nameEl.className = 'food-item-name';
        nameEl.textContent = item.name;
        
        const ratingEl = this.createRatingSection(item);
        
        headerEl.appendChild(nameEl);
        headerEl.appendChild(ratingEl);
        
        const commentEl = this.createCommentSection(item);
        
        cardEl.appendChild(headerEl);
        cardEl.appendChild(commentEl);
        
        return cardEl;
    }
    
    createRatingSection(item) {
        const ratingEl = document.createElement('div');
        ratingEl.className = 'rating-section';
        
        const starRatingEl = document.createElement('div');
        starRatingEl.className = 'star-rating';
        
        // Create 5 stars with half-star support
        for (let i = 1; i <= 5; i++) {
            const starEl = document.createElement('span');
            starEl.className = 'star';
            starEl.textContent = '★';
            starEl.dataset.rating = i;
            
            if (this.currentUser) {
                // Click for full star
                starEl.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.rateItem(item.name, i);
                });
                
                // Right-click for half star
                starEl.addEventListener('contextmenu', (e) => {
                    e.preventDefault();
                    this.rateItem(item.name, i - 0.5);
                });
            }
            
            starRatingEl.appendChild(starEl);
        }
        
        const ratingInfoEl = document.createElement('div');
        ratingInfoEl.className = 'rating-info';
        
        if (item.rating && item.rating.count > 0) {
            ratingInfoEl.textContent = `${item.rating.average} (${item.rating.count} ratings)`;
            this.updateStarDisplay(starRatingEl, item.rating.average);
        } else {
            ratingInfoEl.textContent = 'No ratings yet';
        }
        
        // Add clear rating button if user is logged in
        if (this.currentUser) {
            const clearBtn = document.createElement('button');
            clearBtn.className = 'clear-rating-btn';
            clearBtn.textContent = 'Clear';
            clearBtn.title = 'Remove your rating';
            clearBtn.addEventListener('click', () => this.clearRating(item.name));
            ratingInfoEl.appendChild(clearBtn);
        }
        
        ratingEl.appendChild(starRatingEl);
        ratingEl.appendChild(ratingInfoEl);
        
        return ratingEl;
    }
    
    createCommentSection(item) {
        const commentEl = document.createElement('div');
        commentEl.className = 'comment-section';
        
        if (this.currentUser) {
            // Comment form
            const formEl = document.createElement('div');
            formEl.className = 'comment-form';
            
            const inputEl = document.createElement('textarea');
            inputEl.className = 'comment-input';
            inputEl.placeholder = 'Share your thoughts about this dish...';
            inputEl.maxLength = 500;
            
            const btnEl = document.createElement('button');
            btnEl.className = 'comment-btn';
            btnEl.textContent = 'Add Comment';
            btnEl.addEventListener('click', () => this.addComment(item.name, inputEl));
            
            formEl.appendChild(inputEl);
            formEl.appendChild(btnEl);
            commentEl.appendChild(formEl);
        }
        
        // Comments list
        const commentsEl = document.createElement('div');
        commentsEl.className = 'comments-list';
        
        if (item.comments && item.comments.length > 0) {
            item.comments.forEach(comment => {
                const commentItemEl = this.createCommentItem(comment);
                commentsEl.appendChild(commentItemEl);
            });
        } else if (this.currentUser) {
            const noCommentsEl = document.createElement('div');
            noCommentsEl.className = 'comment-item';
            noCommentsEl.textContent = 'No comments yet';
            commentsEl.appendChild(noCommentsEl);
        }
        
        commentEl.appendChild(commentsEl);
        
        return commentEl;
    }
    
    createCommentItem(comment) {
        const itemEl = document.createElement('div');
        itemEl.className = 'comment-item';
        itemEl.dataset.commentId = comment.id;
        
        const headerEl = document.createElement('div');
        headerEl.className = 'comment-header';
        
        const authorEl = document.createElement('div');
        authorEl.className = 'comment-author';
        authorEl.textContent = comment.username;
        
        const dateEl = document.createElement('div');
        dateEl.className = 'comment-date';
        dateEl.textContent = new Date(comment.created_at).toLocaleDateString();
        
        const actionsEl = document.createElement('div');
        actionsEl.className = 'comment-actions';
        
        // Only show edit/delete buttons for current user's comments
        if (this.currentUser && comment.user_id === this.currentUser.id) {
            const editBtn = document.createElement('button');
            editBtn.className = 'edit-btn';
            editBtn.textContent = 'Edit';
            editBtn.addEventListener('click', () => this.editComment(comment));
            
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-btn';
            deleteBtn.textContent = 'Delete';
            deleteBtn.addEventListener('click', () => this.deleteComment(comment.id));
            
            actionsEl.appendChild(editBtn);
            actionsEl.appendChild(deleteBtn);
        }
        
        headerEl.appendChild(authorEl);
        headerEl.appendChild(dateEl);
        headerEl.appendChild(actionsEl);
        
        const textEl = document.createElement('div');
        textEl.className = 'comment-text';
        textEl.textContent = comment.comment;
        
        itemEl.appendChild(headerEl);
        itemEl.appendChild(textEl);
        
        
        return itemEl;
    }
    
    async rateItem(foodItem, rating) {
        if (!this.currentUser) return;
        
        try {
            const response = await fetch('/api/rating', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.authToken}`
                },
                body: JSON.stringify({ foodItem, rating })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Update the rating display
                this.updateRatingDisplay(foodItem, data.rating);
            } else {
                this.showAuthError(data.message);
            }
        } catch (error) {
            console.error('Rating error:', error);
            this.showAuthError('Failed to submit rating');
        }
    }
    
    async clearRating(foodItem) {
        if (!this.currentUser) return;
        
        try {
            const response = await fetch('/api/rating', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.authToken}`
                },
                body: JSON.stringify({ foodItem })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Update the rating display
                this.updateRatingDisplay(foodItem, data.rating);
            } else {
                this.showAuthError(data.message);
            }
        } catch (error) {
            console.error('Clear rating error:', error);
            this.showAuthError('Failed to clear rating');
        }
    }
    
    async addComment(foodItem, inputEl) {
        if (!this.currentUser) return;
        
        const comment = inputEl.value.trim();
        if (!comment) return;
        
        const btnEl = inputEl.nextElementSibling;
        btnEl.disabled = true;
        btnEl.textContent = 'Adding...';
        
        try {
            const response = await fetch('/api/comment', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.authToken}`
                },
                body: JSON.stringify({
                    foodItem: foodItem,
                    comment: comment
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                inputEl.value = '';
                this.updateCommentsDisplay(foodItem, data.comments);
            } else {
                this.showAuthError(data.message);
            }
        } catch (error) {
            console.error('Comment error:', error);
            this.showAuthError('Failed to add comment');
        } finally {
            btnEl.disabled = false;
            btnEl.textContent = 'Add Comment';
        }
    }
    
    updateRatingDisplay(foodItem, ratingData) {
        // Find the rating section for this food item and update it
        const cards = document.querySelectorAll('.food-item-card');
        cards.forEach(card => {
            const nameEl = card.querySelector('.food-item-name');
            if (nameEl && nameEl.textContent === foodItem) {
                const ratingInfoEl = card.querySelector('.rating-info');
                const starRatingEl = card.querySelector('.star-rating');
                
                if (ratingData.count > 0) {
                    ratingInfoEl.textContent = `${ratingData.average} (${ratingData.count} ratings)`;
                    this.updateStarDisplay(starRatingEl, ratingData.average);
                    
                    // Ensure clear button is present if user is logged in
                    if (this.currentUser && !ratingInfoEl.querySelector('.clear-rating-btn')) {
                        const clearBtn = document.createElement('button');
                        clearBtn.className = 'clear-rating-btn';
                        clearBtn.textContent = 'Clear';
                        clearBtn.title = 'Remove your rating';
                        clearBtn.addEventListener('click', () => this.clearRating(foodItem));
                        ratingInfoEl.appendChild(clearBtn);
                    }
                } else {
                    ratingInfoEl.textContent = 'No ratings yet';
                    this.updateStarDisplay(starRatingEl, 0); // Clear all star visuals
                    
                    // Remove clear button if no ratings
                    const existingClearBtn = ratingInfoEl.querySelector('.clear-rating-btn');
                    if (existingClearBtn) {
                        existingClearBtn.remove();
                    }
                }
            }
        });
    }
    
    updateCommentsDisplay(foodItem, comments) {
        // Find the comments section for this food item and update it
        const cards = document.querySelectorAll('.food-item-card');
        cards.forEach(card => {
            const nameEl = card.querySelector('.food-item-name');
            if (nameEl && nameEl.textContent === foodItem) {
                const commentsEl = card.querySelector('.comments-list');
                commentsEl.innerHTML = '';
                
                if (comments && comments.length > 0) {
                    comments.forEach(comment => {
                        const commentItemEl = this.createCommentItem(comment);
                        commentsEl.appendChild(commentItemEl);
                    });
                } else {
                    const noCommentsEl = document.createElement('div');
                    noCommentsEl.className = 'comment-item';
                    noCommentsEl.textContent = 'No comments yet';
                    commentsEl.appendChild(noCommentsEl);
                }
            }
        });
    }

    editComment(comment) {
        const commentItem = document.querySelector(`[data-comment-id="${comment.id}"]`);
        const textEl = commentItem.querySelector('.comment-text');
        const actionsEl = commentItem.querySelector('.comment-actions');
        
        // Create edit form
        const editForm = document.createElement('div');
        editForm.className = 'edit-form';
        
        const textarea = document.createElement('textarea');
        textarea.className = 'comment-input';
        textarea.value = comment.comment;
        textarea.maxLength = 500;
        
        const buttonContainer = document.createElement('div');
        buttonContainer.className = 'edit-buttons';
        
        const saveBtn = document.createElement('button');
        saveBtn.className = 'save-btn';
        saveBtn.textContent = 'Save';
        saveBtn.addEventListener('click', () => this.saveComment(comment.id, textarea));
        
        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'cancel-btn';
        cancelBtn.textContent = 'Cancel';
        cancelBtn.addEventListener('click', () => {
            editForm.remove();
            textEl.style.display = 'block';
            actionsEl.style.display = 'flex';
        });
        
        buttonContainer.appendChild(saveBtn);
        buttonContainer.appendChild(cancelBtn);
        
        editForm.appendChild(textarea);
        editForm.appendChild(buttonContainer);
        
        // Hide original content and show edit form
        textEl.style.display = 'none';
        actionsEl.style.display = 'none';
        commentItem.appendChild(editForm);
    }

    async saveComment(commentId, textarea) {
        const comment = textarea.value.trim();
        if (!comment) return;
        
        try {
            const response = await fetch(`/api/comment/${commentId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.authToken}`
                },
                body: JSON.stringify({
                    comment: comment
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Find the food item and update comments
                const commentItem = document.querySelector(`[data-comment-id="${commentId}"]`);
                const foodItemCard = commentItem.closest('.food-item-card');
                const foodItemName = foodItemCard.querySelector('.food-item-name').textContent;
                this.updateCommentsDisplay(foodItemName, data.comments);
            } else {
                this.showAuthError(data.message);
            }
        } catch (error) {
            console.error('Comment update error:', error);
            this.showAuthError('Failed to update comment');
        }
    }

    async deleteComment(commentId) {
        if (!confirm('Are you sure you want to delete this comment?')) {
            return;
        }
        
        try {
            const response = await fetch(`/api/comment/${commentId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${this.authToken}`
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Find the food item and update comments
                const commentItem = document.querySelector(`[data-comment-id="${commentId}"]`);
                const foodItemCard = commentItem.closest('.food-item-card');
                const foodItemName = foodItemCard.querySelector('.food-item-name').textContent;
                this.updateCommentsDisplay(foodItemName, data.comments);
            } else {
                this.showAuthError(data.message);
            }
        } catch (error) {
            console.error('Comment delete error:', error);
            this.showAuthError('Failed to delete comment');
        }
    }
    
    updateStarDisplay(starRatingEl, averageRating) {
        const stars = starRatingEl.querySelectorAll('.star');
        stars.forEach((star, index) => {
            const starValue = index + 1;
            star.classList.remove('active', 'half');
            
            if (starValue <= Math.floor(averageRating)) {
                star.classList.add('active');
            } else if (starValue === Math.ceil(averageRating) && averageRating % 1 !== 0) {
                star.classList.add('half');
            }
        });
    }
    
    groupItemsByType(items) {
        const groups = {
            'Pizza': [],
            'Soup': [],
            'Salad': [],
            'Sandwich': [],
            'Pasta': [],
            'Chicken': [],
            'Turkey': [],
            'Beef': [],
            'Pork': [],
            'Fish': [],
            'Vegetarian': [],
            'Dessert': [],
            'Bakery': [],
            'Beverage': [],
            'Other': []
        };
        
        items.forEach(item => {
            const lowerItem = item.toLowerCase();
            
            // Pizza items
            if (lowerItem.includes('pizza')) {
                groups['Pizza'].push(item);
            }
            // Soup items
            else if (lowerItem.includes('soup') || lowerItem.includes('chowder') || lowerItem.includes('bisque')) {
                groups['Soup'].push(item);
            }
            // Salad items
            else if (lowerItem.includes('salad')) {
                groups['Salad'].push(item);
            }
            // Sandwich items
            else if (lowerItem.includes('sandwich') || lowerItem.includes('burger') || lowerItem.includes('pita') || lowerItem.includes('baguette')) {
                groups['Sandwich'].push(item);
            }
            // Pasta items
            else if (lowerItem.includes('pasta') || lowerItem.includes('spaghetti') || lowerItem.includes('penne') || lowerItem.includes('cavatappi')) {
                groups['Pasta'].push(item);
            }
            // Chicken items
            else if (lowerItem.includes('chicken') || lowerItem.includes('nuggets') || lowerItem.includes('tenders')) {
                groups['Chicken'].push(item);
            }
            // Turkey items
            else if (lowerItem.includes('turkey')) {
                groups['Turkey'].push(item);
            }
            // Beef items
            else if (lowerItem.includes('beef') || lowerItem.includes('steak')) {
                groups['Beef'].push(item);
            }
            // Pork items
            else if (lowerItem.includes('pork') || lowerItem.includes('sausage') || lowerItem.includes('bacon')) {
                groups['Pork'].push(item);
            }
            // Fish items
            else if (lowerItem.includes('fish') || lowerItem.includes('tilapia') || lowerItem.includes('shrimp') || lowerItem.includes('clam')) {
                groups['Fish'].push(item);
            }
            // Vegetarian items
            else if (lowerItem.includes('vegan') || lowerItem.includes('tofu') || lowerItem.includes('vegetable') || lowerItem.includes('eggplant') || lowerItem.includes('rice') || lowerItem.includes('beans')) {
                groups['Vegetarian'].push(item);
            }
            // Dessert items
            else if (lowerItem.includes('cookie') || lowerItem.includes('chocolate') || lowerItem.includes('fudge') || lowerItem.includes('dessert') || lowerItem.includes('cake') || lowerItem.includes('pie')) {
                groups['Dessert'].push(item);
            }
            // Bakery items
            else if (lowerItem.includes('bread') || lowerItem.includes('toast') || lowerItem.includes('croissant') || lowerItem.includes('breadstick') || lowerItem.includes('baked')) {
                groups['Bakery'].push(item);
            }
            // Beverage items
            else if (lowerItem.includes('juice') || lowerItem.includes('soda') || lowerItem.includes('coffee') || lowerItem.includes('tea') || lowerItem.includes('water')) {
                groups['Beverage'].push(item);
            }
            // Everything else
            else {
                groups['Other'].push(item);
            }
        });
        
        // Sort each group alphabetically
        Object.keys(groups).forEach(groupName => {
            groups[groupName].sort();
        });
        
        return groups;
    }
    
    createFoodTypeDropdown(foodType, items) {
        const dropdownEl = document.createElement('div');
        dropdownEl.className = 'food-type-dropdown';
        
        const headerEl = document.createElement('div');
        headerEl.className = 'dropdown-header';
        headerEl.innerHTML = `
            <span class="food-type-icon">${this.getFoodTypeIcon(foodType)}</span>
            <span class="food-type-name">${foodType}</span>
            <span class="item-count">(${items.length})</span>
            <span class="dropdown-arrow">▼</span>
        `;
        
        const contentEl = document.createElement('div');
        contentEl.className = 'dropdown-content';
        
        items.forEach(item => {
            const itemEl = document.createElement('div');
            itemEl.className = 'menu-item';
            itemEl.innerHTML = `<div class="menu-item-text">${this.escapeHtml(item)}</div>`;
            contentEl.appendChild(itemEl);
        });
        
        // Toggle functionality
        headerEl.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = contentEl.classList.contains('show');
            
            // Close all other dropdowns first
            document.querySelectorAll('.dropdown-content.show').forEach(otherContent => {
                if (otherContent !== contentEl) {
                    otherContent.classList.remove('show');
                    otherContent.style.maxHeight = '0';
                    const otherArrow = otherContent.previousElementSibling.querySelector('.dropdown-arrow');
                    if (otherArrow) {
                        otherArrow.textContent = '▼';
                    }
                }
            });
            
            if (isOpen) {
                contentEl.classList.remove('show');
                contentEl.style.maxHeight = '0';
            } else {
                contentEl.classList.add('show');
                // Force a reflow to get accurate scrollHeight
                contentEl.style.maxHeight = 'none';
                const height = contentEl.scrollHeight;
                contentEl.style.maxHeight = '0';
                // Use requestAnimationFrame to ensure the transition works
                requestAnimationFrame(() => {
                    contentEl.style.maxHeight = height + 'px';
                });
            }
            const arrow = headerEl.querySelector('.dropdown-arrow');
            arrow.textContent = isOpen ? '▼' : '▲';
        });
        
        dropdownEl.appendChild(headerEl);
        dropdownEl.appendChild(contentEl);
        
        return dropdownEl;
    }
    
    createFoodTypeDropdownWithRatings(foodType, items) {
        const dropdownEl = document.createElement('div');
        dropdownEl.className = 'food-type-dropdown';
        
        const headerEl = document.createElement('div');
        headerEl.className = 'dropdown-header';
        headerEl.innerHTML = `
            <span class="food-type-icon">${this.getFoodTypeIcon(foodType)}</span>
            <span class="food-type-name">${foodType}</span>
            <span class="item-count">(${items.length})</span>
            <span class="dropdown-arrow">▼</span>
        `;
        
        const contentEl = document.createElement('div');
        contentEl.className = 'dropdown-content';
        
        items.forEach(item => {
            const itemEl = this.createFoodItemCard(item);
            contentEl.appendChild(itemEl);
        });
        
        // Toggle functionality
        headerEl.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = contentEl.classList.contains('show');
            
            // Close all other dropdowns first
            document.querySelectorAll('.dropdown-content.show').forEach(otherContent => {
                if (otherContent !== contentEl) {
                    otherContent.classList.remove('show');
                    otherContent.style.maxHeight = '0';
                    const otherArrow = otherContent.previousElementSibling.querySelector('.dropdown-arrow');
                    if (otherArrow) {
                        otherArrow.textContent = '▼';
                    }
                }
            });
            
            if (isOpen) {
                contentEl.classList.remove('show');
                contentEl.style.maxHeight = '0';
            } else {
                contentEl.classList.add('show');
                // Force a reflow to get accurate scrollHeight
                contentEl.style.maxHeight = 'none';
                const height = contentEl.scrollHeight;
                contentEl.style.maxHeight = '0';
                // Use requestAnimationFrame to ensure the transition works
                requestAnimationFrame(() => {
                    contentEl.style.maxHeight = height + 'px';
                });
            }
            const arrow = headerEl.querySelector('.dropdown-arrow');
            arrow.textContent = isOpen ? '▼' : '▲';
        });
        
        dropdownEl.appendChild(headerEl);
        dropdownEl.appendChild(contentEl);
        
        return dropdownEl;
    }
    
    getFoodTypeIcon(foodType) {
        const icons = {
            'Pizza': '🍕',
            'Soup': '🍲',
            'Salad': '🥗',
            'Sandwich': '🥪',
            'Pasta': '🍝',
            'Chicken': '🍗',
            'Turkey': '🦃',
            'Beef': '🥩',
            'Pork': '🐷',
            'Fish': '🐟',
            'Vegetarian': '🌱',
            'Dessert': '🍰',
            'Bakery': '🥖',
            'Beverage': '🥤',
            'Other': '🍽️'
        };
        return icons[foodType] || '🍽️';
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the app when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new MenuApp();
});

// Add some additional functionality for better UX
document.addEventListener('DOMContentLoaded', () => {
    // Auto-refresh once a day at 6:00 AM
    const scheduleDailyRefresh = () => {
        const now = new Date();
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(6, 0, 0, 0); // 6:00 AM
        
        const timeUntilRefresh = tomorrow.getTime() - now.getTime();
        
        setTimeout(() => {
            // Refresh the menu
            const app = new MenuApp();
            app.loadMenu();
            
            // Schedule the next refresh
            scheduleDailyRefresh();
        }, timeUntilRefresh);
    };
    
    // Start the daily refresh schedule
    scheduleDailyRefresh();
    
    // Add keyboard shortcut for refresh (Ctrl+R or Cmd+R)
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
            e.preventDefault();
            const refreshBtn = document.getElementById('refreshBtn');
            if (refreshBtn) {
                refreshBtn.click();
            }
        }
    });
});