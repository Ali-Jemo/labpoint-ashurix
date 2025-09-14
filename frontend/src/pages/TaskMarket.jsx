import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import TaskCard from '../components/TaskCard';
import TaskDetailsModal from '../components/TaskDetailsModal';
import LoadingSpinner from '../components/LoadingSpinner'; // Import LoadingSpinner
import './TaskMarket.css';

const TaskMarket = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState(null);

  useEffect(() => {
    setLoading(true);
    const tasksQuery = query(
      collection(db, 'tasks'),
      where('status', '==', 'open'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(tasksQuery, (querySnapshot) => {
      const openTasks = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTasks(openTasks);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleCardClick = (task) => {
    setSelectedTask(task);
  };

  const handleCloseModal = () => {
    setSelectedTask(null);
  };

  return (
    <div className="task-market-page">
      <h1>Task Market</h1>
      <p>Browse and accept tasks from other students to earn ARI.</p>
      
      {loading && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
          <LoadingSpinner size={40} />
        </div>
      )}

      {!loading && tasks.length === 0 && (
        <div className="empty-state">
          <p>No open tasks available right now. Check back later!</p>
        </div>
      )}

      {!loading && tasks.length > 0 && (
        <div className="task-list">
          {tasks.map(task => (
            <div key={task.id} onClick={() => handleCardClick(task)}>
              <TaskCard task={task} />
            </div>
          ))}
        </div>
      )}

      {selectedTask && (
        <TaskDetailsModal 
          task={selectedTask} 
          onClose={handleCloseModal} 
        />
      )}
    </div>
  );
};

export default TaskMarket;