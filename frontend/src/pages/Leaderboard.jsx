import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import LeaderboardItem from '../components/LeaderboardItem';
import LoadingSpinner from '../components/LoadingSpinner'; // Import LoadingSpinner
import './Leaderboard.css';

const Leaderboard = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('reputation'); // 'reputation' or 'tasks'

  useEffect(() => {
    setLoading(true);
    const usersQuery = query(
      collection(db, 'users'),
      orderBy(filter === 'reputation' ? 'reputation' : 'completedTasks', 'desc')
    );

    const unsubscribe = onSnapshot(usersQuery, (querySnapshot) => {
      const fetchedUsers = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUsers(fetchedUsers);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [filter]); // Re-run effect when filter changes

  return (
    <div className="leaderboard-page">
      <h1>Leaderboard</h1>

      <div className="filters">
        <button 
          className={`filter-btn ${filter === 'reputation' ? 'active' : ''}`} 
          onClick={() => setFilter('reputation')}
        >
          Reputation
        </button>
        <button 
          className={`filter-btn ${filter === 'tasks' ? 'active' : ''}`} 
          onClick={() => setFilter('tasks')}
        >
          Tasks Completed
        </button>
      </div>

      {loading && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
          <LoadingSpinner size={40} />
        </div>
      )}

      {!loading && users.length === 0 && (
        <div className="empty-state">
          <p>No users on the leaderboard yet.</p>
        </div>
      )}

      {!loading && users.length > 0 && (
        <div className="leaderboard-list">
          {users.map((user, index) => (
            <LeaderboardItem key={user.id} user={user} index={index} filter={filter} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Leaderboard;
