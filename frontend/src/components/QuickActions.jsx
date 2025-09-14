import React from 'react';
import { Link } from 'react-router-dom';
import './QuickActions.css';

const QuickActions = () => {
  return (
    <div className="quick-actions">
      <h2>Quick Actions</h2>
      <div className="actions-grid">
        <Link to="/tasks" className="action-btn">
          <div className="action-icon">🔍</div>
          <span>Task Market</span>
        </Link>
        <Link to="/create-task" className="action-btn">
          <div className="action-icon">➕</div>
          <span>Post Task</span>
        </Link>
        <Link to="/leaderboard" className="action-btn">
          <div className="action-icon">🏆</div>
          <span>Leaderboard</span>
        </Link>
      </div>
    </div>
  );
};

export default QuickActions;
