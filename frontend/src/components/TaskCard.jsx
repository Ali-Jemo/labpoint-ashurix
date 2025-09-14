import React from 'react';
import { useAuth } from '../context/AuthContext';
import './TaskCard.css';

// A utility function to format time is needed. I'll add it later.
const formatTimeAgo = (date) => {
    if (!date) return '...';
    // Simple time ago logic
    const seconds = Math.floor((new Date() - date) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return "just now";
}

const TaskCard = ({ task }) => {
  const { currentUser } = useAuth();

  const isOwnTask = task.authorId === currentUser?.uid;
  const isAssignee = task.assigneeId === currentUser?.uid;

  const statusMap = {
    open: { text: 'Open', color: '#10B981' },
    in_progress: { text: 'In Progress', color: '#F59E0B' },
    completed: { text: 'Completed', color: '#6B7280' },
    cancelled: { text: 'Cancelled', color: '#EF4444' },
  };

  const status = statusMap[task.status] || { text: 'Unknown', color: '#6B7280' };
  const timeAgo = formatTimeAgo(task.createdAt?.toDate());

  return (
    <div className="task-card">
      <div className="task-header">
        <h3 className="task-title">{task.title}</h3>
        <p className="task-reward">{task.reward} ARI</p>
      </div>
      <div className="task-meta">
        <p className="task-author">by {task.authorName}</p>
        <p className="task-time">{timeAgo}</p>
      </div>
      <div className="task-badges">
        {isOwnTask && <span className="task-badge own">My Task</span>}
        {isAssignee && <span className="task-badge assigned">Assigned to me</span>}
        <span className="task-status" style={{ backgroundColor: status.color }}>
          {status.text}
        </span>
      </div>
    </div>
  );
};

export default TaskCard;
