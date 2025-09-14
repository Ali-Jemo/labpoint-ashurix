import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import './Header.css';

const Header = () => {
  const { currentUser } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!currentUser) return;

    const notificationsQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', currentUser.uid),
      where('read', '==', false)
    );

    const unsubscribe = onSnapshot(notificationsQuery, (querySnapshot) => {
      setUnreadCount(querySnapshot.size);
    });

    return () => unsubscribe();
  }, [currentUser]);

  return (
    <header className="dashboard-header">
      <div className="user-info">
        <div className="logo-name">
          <Logo size={50} />
          <div>
            <h1>LabPoint</h1>
            <p id="user-greeting">Welcome, {currentUser?.firstName || 'User'}</p>
          </div>
        </div>
        <Link to="/notifications" className="notifications-icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
          {unreadCount > 0 && <span className="badge">{unreadCount}</span>}
        </Link>
      </div>
    </header>
  );
};

export default Header;
