import React from 'react';
import './LeaderboardItem.css';

const LeaderboardItem = ({ user, index, filter }) => {
  const rankClass = index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : '';
  const rankIcon = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}`;

  const score = filter === 'reputation' ? user.reputation : user.completedTasks;
  const scoreUnit = filter === 'reputation' ? '⭐' : ' tasks';

  return (
    <div className="leaderboard-item">
      <div className={`rank ${rankClass}`}>{rankIcon}</div>
      <div className="item-avatar">
        {user.firstName?.charAt(0).toUpperCase()}
      </div>
      <div className="item-info">
        <p>{user.firstName}</p>
        <p>@{user.username || 'unknown'}</p>
      </div>
      <div className="item-score">
        {score} {scoreUnit}
      </div>
    </div>
  );
};

export default LeaderboardItem;
