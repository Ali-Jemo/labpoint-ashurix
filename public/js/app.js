/* ===== LabPoint Ashurix - Enhanced JavaScript ===== */

// --- Configuration & Constants ---
const CONFIG = {
    APP_NAME: 'LabPoint',
    CURRENCY: 'ARI',
    CONVERSION_RATE: 1.5, // 1 ARI = 1.5 minutes
    POST_FEE: 2,
    TRANSACTION_FEE_RATE: 0.01, // 1%
    GEMINI_API_URL: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent',
    ANIMATION_DURATION: 300,
    DEBOUNCE_DELAY: 500,
    MAX_TASK_DESCRIPTION: 1000,
    MIN_TASK_REWARD: 1,
    MAX_TASK_REWARD: 1000
};

// --- Error Types ---
const ERROR_TYPES = {
    VALIDATION: 'VALIDATION_ERROR',
    NETWORK: 'NETWORK_ERROR',
    API: 'API_ERROR',
    AUTH: 'AUTH_ERROR',
    PERMISSION: 'PERMISSION_ERROR',
    UNKNOWN: 'UNKNOWN_ERROR'
};

// --- Utility Functions ---
const Utils = {
    // Debounce function for performance
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // Format currency
    formatCurrency(amount) {
        return `${amount} ${CONFIG.CURRENCY}`;
    },

    // Format time
    formatTime(minutes) {
        if (minutes < 60) {
            return `${minutes} دقيقة`;
        }
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;
        return remainingMinutes > 0 ? `${hours} ساعة و ${remainingMinutes} دقيقة` : `${hours} ساعة`;
    },

    // Generate unique ID
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    // Validate email format
    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },

    // Sanitize HTML
    sanitizeHtml(str) {
        const temp = document.createElement('div');
        temp.textContent = str;
        return temp.innerHTML;
    },

    // Show toast notification
    showToast(message, type = 'info', duration = 3000) {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <span class="toast-icon">${this.getToastIcon(type)}</span>
                <span class="toast-message">${this.sanitizeHtml(message)}</span>
            </div>
        `;
        
        document.body.appendChild(toast);
        
        // Animate in
        setTimeout(() => toast.classList.add('show'), 100);
        
        // Remove after duration
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => document.body.removeChild(toast), 300);
        }, duration);
    },

    getToastIcon(type) {
        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };
        return icons[type] || icons.info;
    }
};

// --- Validation System ---
const Validator = {
    rules: {
        required: (value) => value && value.toString().trim().length > 0,
        minLength: (value, min) => value && value.toString().length >= min,
        maxLength: (value, max) => value && value.toString().length <= max,
        min: (value, min) => !isNaN(value) && parseFloat(value) >= min,
        max: (value, max) => !isNaN(value) && parseFloat(value) <= max,
        email: (value) => Utils.isValidEmail(value),
        number: (value) => !isNaN(value) && !isNaN(parseFloat(value))
    },

    validate(field, value, rules) {
        const errors = [];
        
        for (const rule of rules) {
            if (typeof rule === 'string') {
                if (!this.rules[rule](value)) {
                    errors.push(this.getErrorMessage(rule, field));
                }
            } else if (typeof rule === 'object') {
                const [ruleName, ...params] = rule;
                if (!this.rules[ruleName](value, ...params)) {
                    errors.push(this.getErrorMessage(ruleName, field, params));
                }
            }
        }
        
        return errors;
    },

    getErrorMessage(rule, field, params = []) {
        const messages = {
            required: `${field} مطلوب`,
            minLength: `${field} يجب أن يكون على الأقل ${params[0]} حرف`,
            maxLength: `${field} يجب أن يكون أقل من ${params[0]} حرف`,
            min: `${field} يجب أن يكون على الأقل ${params[0]}`,
            max: `${field} يجب أن يكون أقل من ${params[0]}`,
            email: `${field} يجب أن يكون بريد إلكتروني صحيح`,
            number: `${field} يجب أن يكون رقم صحيح`
        };
        return messages[rule] || `${field} غير صحيح`;
    }
};

// --- Error Handler ---
const ErrorHandler = {
    handle(error, context = '') {
        console.error(`Error in ${context}:`, error);
        
        let userMessage = 'حدث خطأ غير متوقع';
        let errorType = ERROR_TYPES.UNKNOWN;
        
        if (error instanceof ValidationError) {
            userMessage = error.message;
            errorType = ERROR_TYPES.VALIDATION;
        } else if (error instanceof NetworkError) {
            userMessage = 'خطأ في الاتصال بالإنترنت';
            errorType = ERROR_TYPES.NETWORK;
        } else if (error instanceof APIError) {
            userMessage = error.message || 'خطأ في الخادم';
            errorType = ERROR_TYPES.API;
        }
        
        Utils.showToast(userMessage, 'error');
        
        // Log to analytics if available
        if (window.gtag) {
            window.gtag('event', 'exception', {
                description: error.message,
                fatal: false,
                custom_map: {
                    error_type: errorType,
                    context: context
                }
            });
        }
    }
};

// --- Custom Error Classes ---
class ValidationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'ValidationError';
    }
}

class NetworkError extends Error {
    constructor(message) {
        super(message);
        this.name = 'NetworkError';
    }
}

class APIError extends Error {
    constructor(message, status) {
        super(message);
        this.name = 'APIError';
        this.status = status;
    }
}

// --- State Management ---
class AppState {
    constructor() {
        this.state = {
            user: null,
            wallet: null,
            transactions: [],
            tasks: [],
            isLoading: false,
            error: null,
            isAuthenticated: false,
            currentScreen: 'loading',
            screenHistory: []
        };
        this.listeners = [];
    }

    setState(newState) {
        const prevState = { ...this.state };
        this.state = { ...this.state, ...newState };
        this.notifyListeners(prevState, this.state);
    }

    getState() {
        return { ...this.state };
    }

    subscribe(listener) {
        this.listeners.push(listener);
        return () => {
            this.listeners = this.listeners.filter(l => l !== listener);
        };
    }

    notifyListeners(prevState, newState) {
        this.listeners.forEach(listener => {
            try {
                listener(newState, prevState);
            } catch (error) {
                ErrorHandler.handle(error, 'State Listener');
            }
        });
    }
}

// --- Mock Data ---
const MOCK_DATA = {
    user: {
        id: Utils.generateId(),
        first_name: 'علي حسين',
        username: 'jemo',
        balance: 100,
        total_earned: 100,
        total_spent: 0,
        reputation: 100,
        completed_tasks: 0,
        university: 'جامعة بغداد',
        major: 'هندسة البرمجيات',
        year: 3,
        skills: ['JavaScript', 'HTML', 'CSS', 'تصميم واجهات'],
        transactions: [
            {
                id: Utils.generateId(),
                type: 'airdrop',
                amount: 100,
                from: 'System',
                to: 'You',
                description: 'رصيد ترحيبي للعضو المؤسس',
                date: new Date(),
                status: 'completed'
            }
        ]
    },

    tasks: [
        {
            id: Utils.generateId(),
            title: 'مساعدة في واجب التفاضل والتكامل',
            description: 'أحتاج مساعدة في فهم وحل 3 مسائل في موضوع التكامل المحدد.',
            reward: 40,
            author: 'أحمد خالد',
            author_reputation: 250,
            status: 'open',
            category: 'academic',
            created_at: new Date(),
            deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        },
        {
            id: Utils.generateId(),
            title: 'تصميم شعار لمشروع تخرج',
            description: 'مطلوب تصميم شعار بسيط واحترافي لمشروع تخرج في قسم الهندسة.',
            reward: 80,
            author: 'فاطمة علي',
            author_reputation: 400,
            status: 'open',
            category: 'design',
            created_at: new Date(),
            deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
        },
        {
            id: Utils.generateId(),
            title: 'مراجعة وتدقيق تقرير باللغة الإنجليزية',
            description: 'مراجعة تقرير من 5 صفحات وتصحيح الأخطاء الإملائية والنحوية.',
            reward: 30,
            author: 'محمد حسن',
            author_reputation: 150,
            status: 'open',
            category: 'language',
            created_at: new Date(),
            deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
        }
    ]
};

// --- Telegram Integration ---
class TelegramManager {
    constructor() {
        this.webApp = window.Telegram?.WebApp;
        this.isAvailable = !!this.webApp;
        this.init();
    }

    init() {
        if (this.isAvailable) {
            this.webApp.ready();
            this.webApp.expand();
            this.setupTheme();
        }
    }

    setupTheme() {
        if (this.isAvailable) {
            this.webApp.setHeaderColor('#1D2939');
            this.webApp.setBackgroundColor('#0F1419');
        }
    }

    getUser() {
        return this.isAvailable ? this.webApp.initDataUnsafe?.user : null;
    }

    showAlert(message) {
        if (this.isAvailable) {
            this.webApp.showAlert(message);
        } else {
            alert(message);
        }
    }

    showConfirm(message, callback) {
        if (this.isAvailable) {
            this.webApp.showConfirm(message, callback);
        } else {
            const confirmed = confirm(message);
            callback(confirmed);
        }
    }

    hapticFeedback(type) {
        if (this.isAvailable && this.webApp.HapticFeedback) {
            if (['light', 'medium', 'heavy'].includes(type)) {
                this.webApp.HapticFeedback.impactOccurred(type);
            } else {
                this.webApp.HapticFeedback.notificationOccurred(type);
            }
        }
    }

    close() {
        if (this.isAvailable) {
            this.webApp.close();
        }
    }
}

// --- Screen Manager ---
class ScreenManager {
    constructor() {
        this.currentScreen = 'loading';
        this.screenHistory = [];
        this.animations = new Map();
    }

    show(screenId, animate = true) {
        if (screenId === this.currentScreen) return;

        const prevScreen = this.currentScreen;
        this.currentScreen = screenId;
        
        if (animate) {
            this.animateTransition(prevScreen, screenId);
        } else {
            this.switchScreen(screenId);
        }

        this.screenHistory.push(screenId);
        this.onScreenChange(screenId);
    }

    animateTransition(fromScreen, toScreen) {
        const fromElement = document.getElementById(`${fromScreen}-screen`);
        const toElement = document.getElementById(`${toScreen}-screen`);

        if (fromElement && toElement) {
            // Add slide-out animation to current screen
            fromElement.classList.add('slide-out');
            
            // Show new screen after animation
            setTimeout(() => {
                this.switchScreen(toScreen);
                fromElement.classList.remove('slide-out');
            }, CONFIG.ANIMATION_DURATION / 2);
        } else {
            this.switchScreen(toScreen);
        }
    }

    switchScreen(screenId) {
        // Hide all screens
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });

        // Show target screen
        const targetScreen = document.getElementById(`${screenId}-screen`);
        if (targetScreen) {
            targetScreen.classList.add('active');
        }
    }

    onScreenChange(screenId) {
        // Update app state
        appState.setState({ currentScreen: screenId });

        // Load screen-specific data
        switch (screenId) {
            case 'dashboard':
                this.loadDashboard();
                break;
            case 'tasks':
                this.loadTasks();
                break;
            case 'profile':
                this.loadProfile();
                break;
            case 'create-task':
                this.loadCreateTask();
                break;
        }
    }

    loadDashboard() {
        const user = appState.getState().user;
        if (user) {
            this.updateUserGreeting(user.first_name);
            this.updateUniversity(user.university);
            this.updateBalance();
            this.loadRecentTasks();
        }
    }

    loadTasks() {
        this.renderTasks();
    }

    loadProfile() {
        const user = appState.getState().user;
        if (user) {
            this.updateProfile(user);
        }
    }

    loadCreateTask() {
        const user = appState.getState().user;
        if (user) {
            document.getElementById('create-task-balance').textContent = 
                Utils.formatCurrency(user.balance);
        }
    }

    updateUserGreeting(name) {
        const element = document.getElementById('user-greeting');
        if (element) element.textContent = `مرحباً، ${name}`;
    }

    updateUniversity(university) {
        const element = document.getElementById('user-university');
        if (element) element.textContent = university;
    }

    updateBalance() {
        const user = appState.getState().user;
        if (user) {
            const balanceElements = document.querySelectorAll('.balance-amount, #user-balance, #wallet-balance-amount');
            const totalEarnedElements = document.querySelectorAll('#total-earned, #wallet-total-earned');
            const totalSpentElements = document.querySelectorAll('#wallet-total-spent');
            
            balanceElements.forEach(el => el.textContent = Utils.formatCurrency(user.balance));
            totalEarnedElements.forEach(el => el.textContent = Utils.formatCurrency(user.total_earned));
            totalSpentElements.forEach(el => el.textContent = Utils.formatCurrency(user.total_spent));
        }
    }

    loadRecentTasks() {
        const tasks = appState.getState().tasks;
        const container = document.getElementById('dashboard-tasks-list');
        
        if (!container) return;

        container.innerHTML = '';
        
        if (tasks.length > 0) {
            tasks.slice(0, 2).forEach(task => {
                container.appendChild(this.createTaskCard(task));
            });
        } else {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📂</div>
                    <p>لا توجد مهام بعد</p>
                    <p class="empty-subtitle">ابدأ بنشر مهمة أو تصفح المهام المتاحة</p>
                </div>
            `;
        }
    }

    createTaskCard(task) {
        const card = document.createElement('div');
        card.className = 'task-card';
        card.innerHTML = `
            <div class="task-header">
                <h3 class="task-title">${Utils.sanitizeHtml(task.title)}</h3>
                <p class="task-reward">${Utils.formatCurrency(task.reward)}</p>
            </div>
            <p class="task-description">${Utils.sanitizeHtml(task.description.substring(0, 100))}...</p>
            <p class="task-author">نشر بواسطة: ${Utils.sanitizeHtml(task.author)} (⭐ ${task.author_reputation})</p>
        `;
        return card;
    }

    renderTasks() {
        const tasks = appState.getState().tasks;
        const container = document.getElementById('tasks-list-container');
        
        if (!container) return;

        container.innerHTML = '';
        
        if (tasks.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="padding: 4rem 0;">
                    <div class="empty-icon">📂</div>
                    <p>لا توجد مهام متاحة حالياً</p>
                </div>
            `;
            return;
        }

        tasks.forEach(task => {
            if (task.status === 'open') {
                container.appendChild(this.createTaskCard(task));
            }
        });
    }

    updateProfile(user) {
        const elements = {
            'profile-initial': user.first_name.charAt(0),
            'profile-fullname': user.first_name,
            'profile-username': `@${user.username}`,
            'profile-reputation': user.reputation,
            'profile-tasks-completed': user.completed_tasks,
            'profile-university': user.university,
            'profile-major': user.major,
            'profile-year': `السنة ${['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة'][user.year - 1] || 'غير محدد'}`
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) element.textContent = value;
        });

        // Update skills
        const skillsList = document.getElementById('profile-skills-list');
        if (skillsList) {
            skillsList.innerHTML = '';
            user.skills.forEach(skill => {
                const skillTag = document.createElement('span');
                skillTag.className = 'skill-tag';
                skillTag.textContent = skill;
                skillsList.appendChild(skillTag);
            });
        }
    }
}

// --- Transaction Manager ---
class TransactionManager {
    constructor() {
        this.transactions = [];
    }

    addTransaction(transaction) {
        const newTransaction = {
            id: Utils.generateId(),
            timestamp: new Date(),
            status: 'pending',
            ...transaction
        };

        this.transactions.unshift(newTransaction);
        this.updateState();
        return newTransaction;
    }

    updateTransaction(id, updates) {
        const index = this.transactions.findIndex(t => t.id === id);
        if (index !== -1) {
            this.transactions[index] = { ...this.transactions[index], ...updates };
            this.updateState();
        }
    }

    getTransactions() {
        return [...this.transactions];
    }

    updateState() {
        appState.setState({ transactions: this.getTransactions() });
    }
}

// --- Task Manager ---
class TaskManager {
    constructor() {
        this.tasks = [];
    }

    createTask(taskData) {
        const newTask = {
            id: Utils.generateId(),
            status: 'open',
            created_at: new Date(),
            ...taskData
        };

        this.tasks.unshift(newTask);
        this.updateState();
        return newTask;
    }

    updateTask(id, updates) {
        const index = this.tasks.findIndex(t => t.id === id);
        if (index !== -1) {
            this.tasks[index] = { ...this.tasks[index], ...updates };
            this.updateState();
        }
    }

    getTasks() {
        return [...this.tasks];
    }

    updateState() {
        appState.setState({ tasks: this.getTasks() });
    }
}

// --- Gemini AI Integration ---
class GeminiAI {
    constructor() {
        this.apiKey = ''; // Should be set from environment
        this.baseUrl = CONFIG.GEMINI_API_URL;
    }

    async callAPI(prompt, buttonElement = null) {
        if (!this.apiKey) {
            throw new APIError('Gemini API key not configured');
        }

        if (buttonElement) {
            this.setButtonLoading(buttonElement, true);
        }

        try {
            const response = await fetch(`${this.baseUrl}?key=${this.apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                }),
            });

            if (!response.ok) {
                throw new APIError(`API call failed with status: ${response.status}`, response.status);
            }

            const result = await response.json();
            const candidate = result.candidates?.[0];
            
            if (candidate && candidate.content?.parts?.[0]?.text) {
                return candidate.content.parts[0].text;
            } else {
                throw new APIError('Invalid response structure from API');
            }
        } catch (error) {
            if (error instanceof APIError) {
                throw error;
            }
            throw new NetworkError('Failed to connect to AI service');
        } finally {
            if (buttonElement) {
                this.setButtonLoading(buttonElement, false);
            }
        }
    }

    setButtonLoading(button, isLoading) {
        if (isLoading) {
            button.disabled = true;
            button.dataset.originalText = button.innerHTML;
            button.innerHTML = '<span class="loader"></span> جاري التفكير...';
        } else {
            button.disabled = false;
            button.innerHTML = button.dataset.originalText || button.innerHTML;
        }
    }

    async enhanceDescription(title, description) {
        const prompt = `You are a helpful assistant for a student marketplace app. A student is creating a task.
        Task Title: "${title}"
        Current Description: "${description}"
        Your job is to enhance the description. Make it clearer, more detailed, and more appealing for another student who might want to take this task. If the original description is very short, add potential details that might be relevant. Keep the language professional but friendly, suitable for university students. The output should be ONLY the new description text, in Arabic.`;

        return await this.callAPI(prompt);
    }

    async breakdownTask(title, description) {
        const prompt = `You are an academic project manager assistant for a student app. A student is creating a task.
        Task Title: "${title}"
        Task Description: "${description}"
        Your job is to break this main task down into smaller, actionable sub-tasks or steps. List the steps clearly using dashes (-). The output should be ONLY the list of steps, in Arabic.`;

        return await this.callAPI(prompt);
    }
}

// --- Global Instances ---
const appState = new AppState();
const telegramManager = new TelegramManager();
const screenManager = new ScreenManager();
const transactionManager = new TransactionManager();
const taskManager = new TaskManager();
const geminiAI = new GeminiAI();

// --- Main App Class ---
class LabPointApp {
    constructor() {
        this.isInitialized = false;
        this.init();
    }

    async init() {
        try {
            appState.setState({ isLoading: true });
            
            // Initialize with mock data
            await this.initializeMockData();
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Setup state listeners
            this.setupStateListeners();
            
            // Show onboarding after loading
            setTimeout(() => {
                screenManager.show('onboarding');
                appState.setState({ isLoading: false });
            }, 1500);

            this.isInitialized = true;
        } catch (error) {
            ErrorHandler.handle(error, 'App Initialization');
            appState.setState({ isLoading: false, error: error.message });
        }
    }

    async initializeMockData() {
        const user = MOCK_DATA.user;
        const tasks = MOCK_DATA.tasks;
        
        appState.setState({
            user: user,
            wallet: {
                userId: user.id,
                balance: user.balance,
                totalEarned: user.total_earned,
                totalSpent: user.total_spent,
                transactionCount: user.transactions.length
            },
            tasks: tasks,
            transactions: user.transactions,
            isAuthenticated: true
        });

        // Initialize managers with data
        transactionManager.transactions = user.transactions;
        taskManager.tasks = tasks;
    }

    setupEventListeners() {
        // Telegram login
        const loginBtn = document.getElementById('telegram-login-btn');
        if (loginBtn) {
            loginBtn.addEventListener('click', () => this.handleLogin());
        }

        // Task publishing
        const publishBtn = document.getElementById('publish-task-btn');
        if (publishBtn) {
            publishBtn.addEventListener('click', () => this.handlePublishTask());
        }

        // Gemini AI features
        const enhanceBtn = document.getElementById('enhance-description-btn');
        if (enhanceBtn) {
            enhanceBtn.addEventListener('click', (e) => this.handleEnhanceDescription(e));
        }

        const breakdownBtn = document.getElementById('breakdown-task-btn');
        if (breakdownBtn) {
            breakdownBtn.addEventListener('click', (e) => this.handleBreakdownTask(e));
        }

        const appendBtn = document.getElementById('append-subtasks-btn');
        if (appendBtn) {
            appendBtn.addEventListener('click', () => this.handleAppendSubtasks());
        }

        // Form validation
        this.setupFormValidation();
        
        // Leaderboard navigation
        const leaderboardBtn = document.getElementById('leaderboard-nav-btn');
        if (leaderboardBtn) {
            leaderboardBtn.addEventListener('click', () => screenManager.show('leaderboard'));
        }
        
        // Notifications navigation
        const notificationsBtn = document.getElementById('notifications-nav-btn');
        if (notificationsBtn) {
            notificationsBtn.addEventListener('click', () => screenManager.show('notifications'));
        }
        
        // Task details interaction
        const taskCards = document.querySelectorAll('.task-card');
        taskCards.forEach(card => {
            card.addEventListener('click', () => {
                const taskId = card.dataset.taskId;
                const task = this.findTaskById(taskId);
                if (task) {
                    showTaskDetailsModal(task);
                }
            });
        });
    }

    setupFormValidation() {
        const forms = document.querySelectorAll('form, .form-section');
        forms.forEach(form => {
            const inputs = form.querySelectorAll('input, textarea');
            inputs.forEach(input => {
                input.addEventListener('blur', () => this.validateField(input));
                input.addEventListener('input', Utils.debounce(() => this.validateField(input), CONFIG.DEBOUNCE_DELAY));
            });
        });
    }

    setupStateListeners() {
        appState.subscribe((newState, prevState) => {
            // Update UI based on state changes
            if (newState.user !== prevState.user) {
                this.updateUserInterface(newState.user);
            }
            
            if (newState.tasks !== prevState.tasks) {
                this.updateTasksInterface(newState.tasks);
            }
            
            if (newState.transactions !== prevState.transactions) {
                this.updateTransactionsInterface(newState.transactions);
            }
        });
    }

    handleLogin() {
        try {
            telegramManager.hapticFeedback('success');
            screenManager.show('dashboard');
            Utils.showToast('تم تسجيل الدخول بنجاح!', 'success');
        } catch (error) {
            ErrorHandler.handle(error, 'Login');
        }
    }

    async handlePublishTask() {
        try {
            const formData = this.getCreateTaskFormData();
            const validation = this.validateCreateTaskForm(formData);
            
            if (!validation.isValid) {
                throw new ValidationError(validation.errors.join(', '));
            }

            const user = appState.getState().user;
            const totalCost = formData.reward + CONFIG.POST_FEE;

            if (totalCost > user.balance) {
                throw new ValidationError(`رصيدك غير كافٍ. التكلفة الإجمالية: ${Utils.formatCurrency(totalCost)}`);
            }

            // Create task
            const newTask = taskManager.createTask({
                title: formData.title,
                description: formData.description,
                reward: formData.reward,
                publisherId: user.id,
                publisherName: user.first_name,
                category: formData.category || 'general'
            });

            // Update user balance
            const updatedUser = {
                ...user,
                balance: user.balance - totalCost,
                total_spent: user.total_spent + CONFIG.POST_FEE
            };

            appState.setState({ user: updatedUser });

            // Add transaction
            transactionManager.addTransaction({
                type: 'task_fee',
                amount: CONFIG.POST_FEE,
                from: user.id,
                to: 'System',
                description: `رسوم نشر مهمة: ${formData.title}`,
                status: 'completed'
            });

            // Clear form
            this.clearCreateTaskForm();

            // Show success message
            telegramManager.hapticFeedback('success');
            Utils.showToast('تم نشر مهمتك بنجاح!', 'success');

            // Navigate to tasks screen
            screenManager.show('tasks');

        } catch (error) {
            ErrorHandler.handle(error, 'Publish Task');
        }
    }

    async handleEnhanceDescription(event) {
        try {
            const title = document.getElementById('create-task-title').value;
            const description = document.getElementById('create-task-description').value;

            if (!title.trim()) {
                throw new ValidationError('الرجاء كتابة عنوان المهمة أولاً');
            }

            const enhancedDescription = await geminiAI.enhanceDescription(title, description);
            
            if (enhancedDescription) {
                document.getElementById('create-task-description').value = enhancedDescription;
                telegramManager.hapticFeedback('success');
                Utils.showToast('تم تحسين الوصف بنجاح!', 'success');
            }

        } catch (error) {
            ErrorHandler.handle(error, 'Enhance Description');
        }
    }

    async handleBreakdownTask(event) {
        try {
            const title = document.getElementById('create-task-title').value;
            const description = document.getElementById('create-task-description').value;

            if (!title.trim()) {
                throw new ValidationError('الرجاء كتابة عنوان المهمة أولاً');
            }

            const subtasks = await geminiAI.breakdownTask(title, description);
            
            if (subtasks) {
                const container = document.getElementById('subtasks-container');
                const resultDiv = document.getElementById('subtasks-result');
                
                resultDiv.textContent = subtasks;
                container.classList.remove('hidden');
                
                telegramManager.hapticFeedback('success');
                Utils.showToast('تم تقسيم المهمة بنجاح!', 'success');
            }

        } catch (error) {
            ErrorHandler.handle(error, 'Breakdown Task');
        }
    }

    handleAppendSubtasks() {
        try {
            const descriptionTextarea = document.getElementById('create-task-description');
            const subtasksText = document.getElementById('subtasks-result').textContent;

            const currentDescription = descriptionTextarea.value.trim();
            const separator = currentDescription ? '\n\n' : '';
            const header = "الخطوات المطلوبة:\n";

            descriptionTextarea.value = `${currentDescription}${separator}${header}${subtasksText}`;
            document.getElementById('subtasks-container').classList.add('hidden');
            
            Utils.showToast('تم إضافة الخطوات للوصف!', 'success');

        } catch (error) {
            ErrorHandler.handle(error, 'Append Subtasks');
        }
    }

    getCreateTaskFormData() {
        return {
            title: document.getElementById('create-task-title')?.value?.trim() || '',
            description: document.getElementById('create-task-description')?.value?.trim() || '',
            reward: parseInt(document.getElementById('create-task-reward')?.value) || 0,
            category: 'general' // Default category
        };
    }

    validateCreateTaskForm(formData) {
        const errors = [];

        // Validate title
        const titleErrors = Validator.validate('عنوان المهمة', formData.title, [
            'required',
            ['minLength', 5],
            ['maxLength', 100]
        ]);
        errors.push(...titleErrors);

        // Validate description
        const descErrors = Validator.validate('وصف المهمة', formData.description, [
            'required',
            ['minLength', 20],
            ['maxLength', CONFIG.MAX_TASK_DESCRIPTION]
        ]);
        errors.push(...descErrors);

        // Validate reward
        const rewardErrors = Validator.validate('مبلغ المكافأة', formData.reward, [
            'required',
            'number',
            ['min', CONFIG.MIN_TASK_REWARD],
            ['max', CONFIG.MAX_TASK_REWARD]
        ]);
        errors.push(...rewardErrors);

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    validateField(field) {
        const value = field.value;
        const fieldName = field.previousElementSibling?.textContent || field.placeholder || 'هذا الحقل';
        
        // Clear previous errors
        this.clearFieldError(field);
        
        // Basic validation based on field type
        let errors = [];
        
        if (field.required && !value.trim()) {
            errors.push(`${fieldName} مطلوب`);
        }
        
        if (field.type === 'email' && value && !Utils.isValidEmail(value)) {
            errors.push('البريد الإلكتروني غير صحيح');
        }
        
        if (field.type === 'number' && value && isNaN(parseFloat(value))) {
            errors.push('يجب أن يكون رقم صحيح');
        }
        
        if (errors.length > 0) {
            this.showFieldError(field, errors[0]);
        }
        
        return errors.length === 0;
    }

    showFieldError(field, message) {
        field.classList.add('error');
        
        const errorElement = document.createElement('div');
        errorElement.className = 'error-message';
        errorElement.textContent = message;
        
        field.parentNode.appendChild(errorElement);
    }

    clearFieldError(field) {
        field.classList.remove('error');
        const errorElement = field.parentNode.querySelector('.error-message');
        if (errorElement) {
            errorElement.remove();
        }
    }

    clearCreateTaskForm() {
        const fields = [
            'create-task-title',
            'create-task-description',
            'create-task-reward'
        ];
        
        fields.forEach(id => {
            const field = document.getElementById(id);
            if (field) {
                field.value = '';
                this.clearFieldError(field);
            }
        });
        
        // Hide subtasks container
        const container = document.getElementById('subtasks-container');
        if (container) {
            container.classList.add('hidden');
        }
    }

    updateUserInterface(user) {
        // Update balance displays
        screenManager.updateBalance();
        
        // Update profile if on profile screen
        if (appState.getState().currentScreen === 'profile') {
            screenManager.updateProfile(user);
        }
    }

    updateTasksInterface(tasks) {
        // Update tasks display if on tasks screen
        if (appState.getState().currentScreen === 'tasks') {
            screenManager.renderTasks();
        }
        
        // Update dashboard tasks
        if (appState.getState().currentScreen === 'dashboard') {
            screenManager.loadRecentTasks();
        }

        // Update leaderboard if on leaderboard screen
        if (appState.getState().currentScreen === 'leaderboard') {
            leaderboardManager.renderLeaderboard();
        }
    }

    updateTransactionsInterface(transactions) {
        // Update transaction history if on wallet screen
        if (appState.getState().currentScreen === 'wallet') {
            this.renderTransactions(transactions);
        }
    }

    renderTransactions(transactions) {
        const container = document.getElementById('transaction-list');
        if (!container) return;

        container.innerHTML = '';

        if (transactions.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>لا توجد معاملات بعد</p>
                </div>
            `;
            return;
        }

        transactions.forEach(transaction => {
            const item = document.createElement('div');
            item.className = 'transaction-item';
            
            const isReceived = transaction.to === 'You' || transaction.amount > 0;
            const amountColor = isReceived ? 'var(--success)' : 'var(--text-primary)';
            const sign = isReceived ? '+' : '-';
            const icon = isReceived ? '📥' : '📤';

            item.innerHTML = `
                <div class="transaction-content">
                    <div class="transaction-icon">${icon}</div>
                    <div class="transaction-details">
                        <p class="transaction-description">${Utils.sanitizeHtml(transaction.description)}</p>
                        <p class="transaction-date">${transaction.date.toLocaleDateString('ar-EG')}</p>
                    </div>
                </div>
                <div class="transaction-amount" style="color: ${amountColor}">
                    ${sign}${Utils.formatCurrency(Math.abs(transaction.amount))}
                </div>
            `;

            container.appendChild(item);
        });
    }

    findTaskById(taskId) {
        const tasks = appState.getState().tasks || [];
        return tasks.find(task => task.id === taskId);
    }

    // Extend existing methods to support new features
    async handleTaskInteraction(action, taskId) {
        try {
            const user = appState.getState().user;
            const task = this.findTaskById(taskId);
            
            if (!task) {
                throw new ValidationError('المهمة غير موجودة');
            }
            
            switch (action) {
                case 'accept':
                    // Validate user can accept task
                    if (task.publisher_id === user.id) {
                        throw new ValidationError('لا يمكنك قبول مهمتك الخاصة');
                    }
                    
                    // Update task status
                    task.status = 'in_progress';
                    task.assignee_id = user.id;
                    task.assigned_at = new Date().toISOString();
                    
                    // Add notification
                    notificationsManager.addNotification({
                        type: 'task',
                        title: 'مهمة جديدة',
                        message: `لقد قبلت مهمة: ${task.title}`
                    });
                    
                    break;
                
                case 'complete':
                    // Validate task completion
                    if (task.assignee_id !== user.id) {
                        throw new ValidationError('ليس لديك صلاحية إكمال هذه المهمة');
                    }
                    
                    // Update task status
                    task.status = 'completed';
                    task.completed_at = new Date().toISOString();
                    
                    // Update user stats
                    user.balance += task.reward;
                    user.total_earned += task.reward;
                    user.completed_tasks += 1;
                    
                    // Add transaction
                    transactionManager.addTransaction({
                        type: 'task_reward',
                        amount: task.reward,
                        description: `مكافأة مهمة: ${task.title}`
                    });
                    
                    // Add notification
                    notificationsManager.addNotification({
                        type: 'reward',
                        title: 'مهمة مكتملة',
                        message: `تم إكمال مهمة وكسب ${Utils.formatCurrency(task.reward)}`
                    });
                    
                    break;
                
                case 'cancel':
                    // Validate task cancellation
                    if (task.publisher_id !== user.id && task.assignee_id !== user.id) {
                        throw new ValidationError('ليس لديك صلاحية إلغاء هذه المهمة');
                    }
                    
                    // Update task status
                    task.status = 'cancelled';
                    task.cancelled_at = new Date().toISOString();
                    
                    // Refund partial reward if task was in progress
                    if (task.status === 'in_progress') {
                        const refundAmount = Math.floor(task.reward / 2);
                        user.balance += refundAmount;
                        
                        // Add transaction
                        transactionManager.addTransaction({
                            type: 'task_refund',
                            amount: refundAmount,
                            description: `استرداد جزئي لمهمة: ${task.title}`
                        });
                    }
                    
                    // Add notification
                    notificationsManager.addNotification({
                        type: 'task',
                        title: 'مهمة ملغاة',
                        message: `تم إلغاء المهمة: ${task.title}`
                    });
                    
                    break;
                
                default:
                    throw new ValidationError('إجراء غير صالح');
            }
            
            // Update state
            appState.setState({ 
                tasks: [...appState.getState().tasks],
                user: { ...user }
            });
            
            // Show success toast
            Utils.showToast(`تم ${action} المهمة بنجاح`, 'success');
            
        } catch (error) {
            ErrorHandler.handle(error, `Task ${action}`);
        }
    }
}

// --- Global Functions for HTML onclick handlers ---
window.showScreen = (screenId) => {
    screenManager.show(screenId);
};

window.showSendModal = () => {
    const modal = document.getElementById('send-modal');
    if (modal) {
        modal.classList.remove('hidden');
    }
};

window.hideSendModal = () => {
    const modal = document.getElementById('send-modal');
    if (modal) {
        modal.classList.add('hidden');
    }
};

window.sendARI = () => {
    try {
        const recipient = document.getElementById('recipient-id')?.value?.trim();
        const amount = parseInt(document.getElementById('send-amount')?.value);
        const description = document.getElementById('send-description')?.value?.trim() || 'تحويل';

        // Validation
        if (!recipient) {
            throw new ValidationError('الرجاء إدخال معرف المستلم');
        }
        
        if (!amount || amount <= 0) {
            throw new ValidationError('المبلغ يجب أن يكون أكبر من صفر');
        }

        const user = appState.getState().user;
        if (amount > user.balance) {
            throw new ValidationError('الرصيد غير كافٍ');
        }

        // Update user balance
        const updatedUser = {
            ...user,
            balance: user.balance - amount,
            total_spent: user.total_spent + amount
        };

        appState.setState({ user: updatedUser });

        // Add transaction
        transactionManager.addTransaction({
            type: 'transfer',
            amount: -amount,
            from: user.id,
            to: recipient,
            description: description,
            status: 'completed'
        });

        // Clear form and hide modal
        document.getElementById('recipient-id').value = '';
        document.getElementById('send-amount').value = '';
        document.getElementById('send-description').value = '';
        
        hideSendModal();
        
        telegramManager.hapticFeedback('success');
        Utils.showToast(`تم إرسال ${Utils.formatCurrency(amount)} بنجاح!`, 'success');

    } catch (error) {
        ErrorHandler.handle(error, 'Send ARI');
    }
};

// --- Initialize App ---
document.addEventListener('DOMContentLoaded', () => {
    try {
        window.labPointApp = new LabPointApp();
    } catch (error) {
        console.error('Failed to initialize app:', error);
        Utils.showToast('فشل في تحميل التطبيق', 'error');
    }
});

// --- Service Worker Registration (for PWA features) ---
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}
