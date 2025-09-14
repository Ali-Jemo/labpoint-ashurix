import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import NotificationItem from '../components/NotificationItem'; // Will be created next
import './Notifications.css';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const { currentUser } = useAuth();

  useEffect(() => {
    if (!currentUser) return;

    setLoading(true);
    const notificationsQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(notificationsQuery, (querySnapshot) => {
      const userNotifications = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setNotifications(userNotifications);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  const markAsRead = async (notificationId) => {
    try {
      const notificationRef = doc(db, 'notifications', notificationId);
      await updateDoc(notificationRef, { read: true });
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  return (
    <div className="notifications-page">
      <h1>Notifications</h1>
      {loading && <p>Loading notifications...</p>}
      {!loading && notifications.length === 0 && (
        <div className="empty-state">
          <p>No notifications yet.</p>
        </div>
      )}
      <div className="notification-list">
        {notifications.map(notification => (
          <NotificationItem 
            key={notification.id} 
            notification={notification} 
            onMarkAsRead={markAsRead} 
          />
        ))}
      </div>
    </div>
  );
};

export default Notifications;
