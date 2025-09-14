import React from 'react';
import './NotificationItem.css';

const NotificationItem = ({ notification, onMarkAsRead }) => {
  const typeIcons = {
    task_accepted: '📋',
    task_completed: '✅',
    task_reward: '💰',
    transfer_received: '📥',
    system: '🔔',
  };

  const icon = typeIcons[notification.type] || '🔔';
  const time = notification.createdAt?.toDate()?.toLocaleDateString('en-US') || 'Now';

  return (
    <div className={`notification-item ${!notification.read ? 'unread' : ''}`}>
      <div className="notification-icon">{icon}</div>
      <div className="notification-content">
        <h4>{notification.title}</h4>
        <p>{notification.message}</p>
        <span className="notification-time">{time}</span>
      </div>
      {!notification.read && (
        <button onClick={() => onMarkAsRead(notification.id)} className="dismiss-btn">×</button>
      )}
    </div>
  );
};

export default NotificationItem;
