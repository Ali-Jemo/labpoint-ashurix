import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import TaskCard from './TaskCard';
import LoadingSpinner from './LoadingSpinner'; // Import LoadingSpinner
import './TaskList.css';

const TaskList = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const { currentUser } = useAuth();

  useEffect(() => {
    if (!currentUser) return;

    setLoading(true);
    
    const tasksById = {};

    const processSnapshot = (snapshot) => {
        snapshot.forEach(doc => {
            tasksById[doc.id] = { id: doc.id, ...doc.data() };
        });
        const mergedTasks = Object.values(tasksById);
        setTasks(mergedTasks);
        setLoading(false);
    };

    const q1 = query(
      collection(db, 'tasks'),
      where('authorId', '==', currentUser.uid)
    );
    const q2 = query(
      collection(db, 'tasks'),
      where('assigneeId', '==', currentUser.uid)
    );

    const unsub1 = onSnapshot(q1, processSnapshot);
    const unsub2 = onSnapshot(q2, processSnapshot);

    // Detach listeners on cleanup
    return () => {
      unsub1();
      unsub2();
    };
  }, [currentUser]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
        <LoadingSpinner size={40} />
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📂</div>
        <p>No tasks or activities yet.</p>
        <p className="empty-subtitle">Post a task or accept one from the market!</p>
      </div>
    );
  }
  
  // Sort tasks by creation date, newest first
  const sortedTasks = tasks.sort((a, b) => (b.createdAt?.toDate() || 0) - (a.createdAt?.toDate() || 0));

  return (
    <div className="task-list">
      {sortedTasks.map(task => (
        <TaskCard key={task.id} task={task} />
      ))}
    </div>
  );
};

export default TaskList;