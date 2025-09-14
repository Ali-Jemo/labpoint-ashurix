/* ===== LabPoint Advanced Features ===== */

// Leaderboard Management
class LeaderboardManager {
    constructor() {
        this.leaderboardList = document.getElementById('leaderboard-list');
        this.filterButtons = document.querySelectorAll('.filter-btn');
        this.setupEventListeners();
    }

    setupEventListeners() {
        this.filterButtons.forEach(button => {
            button.addEventListener('click', () => {
                // Remove active class from all buttons
                this.filterButtons.forEach(btn => btn.classList.remove('active'));
                
                // Add active class to clicked button
                button.classList.add('active');
                
                // Render leaderboard based on filter
                const filter = button.dataset.filter;
                this.renderLeaderboard(filter);
            });
        });
    }

    renderLeaderboard(filter = 'reputation') {
        const users = appState.getState().users || [];
        
        // Sort users based on filter
        const sortedUsers = users.sort((a, b) => {
            if (filter === 'reputation') {
                return b.reputation - a.reputation;
            } else if (filter === 'tasks') {
                return b.completed_tasks - a.completed_tasks;
            }
        });

        // Clear previous list
        this.leaderboardList.innerHTML = '';

        // Render top 10 users
        sortedUsers.slice(0, 10).forEach((user, index) => {
            const userItem = document.createElement('div');
            userItem.className = 'leaderboard-item';
            
            userItem.innerHTML = `
                <div class="leaderboard-rank">${index + 1}</div>
                <div class="leaderboard-user-info">
                    <div class="leaderboard-avatar">${user.first_name.charAt(0)}</div>
                    <div class="leaderboard-details">
                        <h3>${user.first_name}</h3>
                        <p>@${user.username || 'غير محدد'}</p>
                    </div>
                </div>
                <div class="leaderboard-stats">
                    ${filter === 'reputation' 
                        ? `<span class="stat-value">${user.reputation} ⭐</span>` 
                        : `<span class="stat-value">${user.completed_tasks} مهمة</span>`
                    }
                </div>
            `;

            this.leaderboardList.appendChild(userItem);
        });
    }
}

// Notifications Management
class NotificationsManager {
    constructor() {
        this.notificationsList = document.getElementById('notifications-list');
        this.clearButton = document.querySelector('.clear-btn');
        this.notifications = [];
        this.setupEventListeners();
    }

    setupEventListeners() {
        if (this.clearButton) {
            this.clearButton.addEventListener('click', () => this.clearAllNotifications());
        }
    }

    addNotification(notification) {
        this.notifications.unshift({
            id: Utils.generateId(),
            ...notification,
            timestamp: new Date()
        });

        this.renderNotifications();
    }

    renderNotifications() {
        this.notificationsList.innerHTML = '';

        if (this.notifications.length === 0) {
            this.notificationsList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">🔔</div>
                    <p>لا توجد إشعارات</p>
                </div>
            `;
            return;
        }

        this.notifications.forEach(notification => {
            const notificationItem = document.createElement('div');
            notificationItem.className = 'notification-item';
            
            notificationItem.innerHTML = `
                <div class="notification-icon">${this.getNotificationIcon(notification.type)}</div>
                <div class="notification-content">
                    <h4>${notification.title}</h4>
                    <p>${notification.message}</p>
                    <span class="notification-time">${this.formatTime(notification.timestamp)}</span>
                </div>
                <button class="dismiss-btn" onclick="notificationsManager.dismissNotification('${notification.id}')">×</button>
            `;

            this.notificationsList.appendChild(notificationItem);
        });
    }

    dismissNotification(id) {
        this.notifications = this.notifications.filter(n => n.id !== id);
        this.renderNotifications();
    }

    clearAllNotifications() {
        this.notifications = [];
        this.renderNotifications();
    }

    getNotificationIcon(type) {
        const icons = {
            task: '📋',
            reward: '💰',
            message: '💬',
            system: '🔔'
        };
        return icons[type] || '🔔';
    }

    formatTime(timestamp) {
        const now = new Date();
        const diff = now - new Date(timestamp);
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) return `منذ ${days} يوم`;
        if (hours > 0) return `منذ ${hours} ساعة`;
        if (minutes > 0) return `منذ ${minutes} دقيقة`;
        return 'الآن';
    }
}

// Task Details Modal
function showTaskDetailsModal(task) {
    const modal = document.getElementById('task-details-modal');
    const titleEl = document.getElementById('task-details-title');
    const descriptionEl = document.getElementById('task-details-description');
    const rewardEl = document.getElementById('task-details-reward');
    const publisherEl = document.getElementById('task-details-publisher');
    const statusEl = document.getElementById('task-details-status');
    const dateEl = document.getElementById('task-details-date');
    const actionBtn = document.getElementById('task-action-btn');

    // Populate modal with task details
    titleEl.textContent = task.title;
    descriptionEl.textContent = task.description;
    rewardEl.textContent = Utils.formatCurrency(task.reward);
    publisherEl.textContent = task.author;
    
    // Determine status display
    const statusMap = {
        'open': { text: 'متاحة', color: 'var(--success)' },
        'in_progress': { text: 'قيد التنفيذ', color: 'var(--warning)' },
        'completed': { text: 'مكتملة', color: 'var(--text-secondary)' },
        'cancelled': { text: 'ملغاة', color: 'var(--error)' }
    };
    const statusInfo = statusMap[task.status] || { text: 'غير معروف', color: 'var(--text-primary)' };
    statusEl.textContent = statusInfo.text;
    statusEl.style.color = statusInfo.color;

    // Format date
    dateEl.textContent = new Date(task.created_at).toLocaleDateString('ar-EG');

    // Configure action button based on task status
    if (task.status === 'open') {
        actionBtn.textContent = 'قبول المهمة';
        actionBtn.className = 'btn-primary';
        actionBtn.onclick = () => acceptTask(task.id);
    } else if (task.status === 'in_progress') {
        actionBtn.textContent = 'إكمال المهمة';
        actionBtn.className = 'btn-success';
        actionBtn.onclick = () => completeTask(task.id);
    } else {
        actionBtn.style.display = 'none';
    }

    // Show modal
    modal.classList.remove('hidden');
}

function hideTaskDetailsModal() {
    const modal = document.getElementById('task-details-modal');
    modal.classList.add('hidden');
}

function acceptTask(taskId) {
    // Implement task acceptance logic
    telegramManager.showConfirm('هل أنت متأكد من قبول هذه المهمة؟', (confirmed) => {
        if (confirmed) {
            // Send command to bot to accept task
            // This would typically involve a backend API call
            Utils.showToast('تم قبول المهمة', 'success');
            hideTaskDetailsModal();
        }
    });
}

function completeTask(taskId) {
    // Implement task completion logic
    telegramManager.showConfirm('هل أنت متأكد من إكمال هذه المهمة؟', (confirmed) => {
        if (confirmed) {
            // Send command to bot to complete task
            // This would typically involve a backend API call
            Utils.showToast('تم إكمال المهمة', 'success');
            hideTaskDetailsModal();
        }
    });
}

// Initialize advanced features
document.addEventListener('DOMContentLoaded', () => {
    window.leaderboardManager = new LeaderboardManager();
    window.notificationsManager = new NotificationsManager();

    // Example of adding a notification
    notificationsManager.addNotification({
        type: 'task',
        title: 'مهمة جديدة',
        message: 'لديك مهمة جديدة متاحة للقبول'
    });
});

