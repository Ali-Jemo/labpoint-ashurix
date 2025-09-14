import React, { useState } from 'react';
import { doc, updateDoc, serverTimestamp, runTransaction, addDoc, collection } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from './LoadingSpinner'; // Import LoadingSpinner
import './TaskDetailsModal.css';

const POST_FEE = 2; // Should come from a config file later

const TaskDetailsModal = ({ task, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { currentUser } = useAuth();

  const handleAcceptTask = async () => {
    if (!currentUser) {
      setError("You must be logged in to accept a task.");
      return;
    }
    if (currentUser.uid === task.authorId) {
        setError("You cannot accept your own task.");
        return;
    }
    if (task.status !== 'open') {
        setError("This task is no longer open.");
        return;
    }

    setLoading(true);
    setError('');

    try {
      const taskRef = doc(db, 'tasks', task.id);
      await updateDoc(taskRef, {
        status: 'in_progress',
        assigneeId: currentUser.uid,
        assigneeName: currentUser.firstName,
        assigneeUsername: currentUser.username,
        acceptedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      
      // Add notification for the task author
      await addDoc(collection(db, 'notifications'), {
        userId: task.authorId,
        type: 'task_accepted',
        title: 'Task Accepted!',
        message: `${currentUser.firstName} accepted your task: "${task.title}"`, // Use currentUser.firstName
        relatedTaskId: task.id,
        read: false,
        createdAt: serverTimestamp(),
      });
      
      alert('Task accepted successfully!');
      onClose(); // Close the modal

    } catch (err) {
      console.error("Error accepting task:", err);
      setError("Failed to accept the task. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteTask = async () => {
    if (!currentUser || currentUser.uid !== task.assigneeId) {
      setError("You are not authorized to complete this task.");
      return;
    }
    if (task.status !== 'in_progress') {
        setError("This task is not in progress.");
        return;
    }

    setLoading(true);
    setError('');

    try {
      const taskRef = doc(db, 'tasks', task.id);
      const authorRef = doc(db, 'users', task.authorId);
      const assigneeRef = doc(db, 'users', task.assigneeId);

      await runTransaction(db, async (transaction) => {
        const authorDoc = await transaction.get(authorRef);
        const assigneeDoc = await transaction.get(assigneeRef);

        const currentAuthorBalance = authorDoc.data().balance;
        const currentAssigneeBalance = assigneeDoc.data().balance;

        if (currentAuthorBalance < task.reward) {
          throw new Error("Author has insufficient balance to pay the reward.");
        }

        // Update task status
        transaction.update(taskRef, {
          status: 'completed',
          completedAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });

        // Transfer reward from author to assignee
        transaction.update(authorRef, {
          balance: currentAuthorBalance - task.reward,
          totalSpent: (authorDoc.data().totalSpent || 0) + task.reward,
        });
        transaction.update(assigneeRef, {
          balance: currentAssigneeBalance + task.reward,
          totalEarned: (assigneeDoc.data().totalEarned || 0) + task.reward,
          completedTasks: (assigneeDoc.data().completedTasks || 0) + 1,
          reputation: (assigneeDoc.data().reputation || 100) + 5, // Increase reputation
        });
      });

      // Record transactions (outside the main balance transaction)
      await addDoc(collection(db, 'transactions'), {
        userId: task.authorId,
        type: 'task_payment',
        amount: -task.reward,
        description: `Payment for task: "${task.title}"`, // Use task.title
        relatedTaskId: task.id,
        relatedUserId: task.assigneeId,
        createdAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'transactions'), {
        userId: task.assigneeId,
        type: 'task_reward',
        amount: task.reward,
        description: `Reward for task: "${task.title}"`, // Use task.title
        relatedTaskId: task.id,
        relatedUserId: task.authorId,
        createdAt: serverTimestamp(),
      });

      // Create notifications
      await addDoc(collection(db, 'notifications'), {
        userId: task.authorId,
        type: 'task_completed',
        title: 'Task Completed!',
        message: `${currentUser.firstName} completed your task: "${task.title}"`, // Use currentUser.firstName
        relatedTaskId: task.id,
        read: false,
        createdAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'notifications'), {
        userId: task.assigneeId,
        type: 'task_reward',
        title: 'Task Reward!',
        message: `You received ${task.reward} ARI for completing: "${task.title}"`, // Use task.title
        relatedTaskId: task.id,
        read: false,
        createdAt: serverTimestamp(),
      });

      alert('Task marked as completed!');
      onClose();

    } catch (err) {
      console.error("Error completing task:", err);
      setError(err.message || 'Failed to complete task. Please try again.');
    }
  };

  const handleCancelTask = async () => {
    if (!currentUser || currentUser.uid !== task.authorId) {
      setError("You are not authorized to cancel this task.");
      return;
    }
    if (task.status !== 'open') {
        setError("Only open tasks can be cancelled.");
        return;
    }

    setLoading(true);
    setError('');

    try {
      const taskRef = doc(db, 'tasks', task.id);
      const authorRef = doc(db, 'users', task.authorId);

      await runTransaction(db, async (transaction) => {
        const authorDoc = await transaction.get(authorRef);
        const currentAuthorBalance = authorDoc.data().balance;

        // Update task status
        transaction.update(taskRef, {
          status: 'cancelled',
          cancelledAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });

        // Refund posting fee to author
        transaction.update(authorRef, {
          balance: currentAuthorBalance + POST_FEE,
          totalEarned: (authorDoc.data().totalEarned || 0) + POST_FEE,
        });
      });

      // Record transaction (outside the main balance transaction)
      await addDoc(collection(db, 'transactions'), {
        userId: task.authorId,
        type: 'task_refund',
        amount: POST_FEE,
        description: `Refund for cancelled task: "${task.title}"`, // Use task.title
        relatedTaskId: task.id,
        createdAt: serverTimestamp(),
      });

      // Create notification
      await addDoc(collection(db, 'notifications'), {
        userId: task.authorId,
        type: 'task_cancelled',
        title: 'Task Cancelled!',
        message: `Your task "${task.title}" has been cancelled and ${POST_FEE} ARI refunded.`, // Use task.title
        relatedTaskId: task.id,
        read: false,
        createdAt: serverTimestamp(),
      });

      alert('Task cancelled successfully!');
      onClose();

    } catch (err) {
      console.error("Error cancelling task:", err);
      setError(err.message || 'Failed to cancel task. Please try again.');
    }
  };

  // Determine which buttons to show
  const renderActionButtons = () => {
    if (!currentUser) return null; // No buttons if not logged in

    // Task Author actions
    if (currentUser.uid === task.authorId) {
      if (task.status === 'open') {
        return (
          <button onClick={handleCancelTask} className="btn-secondary" disabled={loading}>
            {loading ? <LoadingSpinner size={20} color="white" /> : 'Cancel Task'}
          </button>
        );
      }
      // No action for author if in_progress or completed
      return null;
    }

    // Task Assignee actions
    if (currentUser.uid === task.assigneeId) {
      if (task.status === 'in_progress') {
        return (
          <button onClick={handleCompleteTask} className="btn-primary" disabled={loading}>
            {loading ? <LoadingSpinner size={20} color="white" /> : 'Mark as Completed'}
          </button>
        );
      }
      // No action for assignee if open or completed
      return null;
    }

    // Other users (not author or assignee) - can only accept open tasks
    if (task.status === 'open') {
      return (
        <button onClick={handleAcceptTask} className="btn-primary" disabled={loading}>
          {loading ? <LoadingSpinner size={20} color="white" /> : 'Accept Task'}
        </button>
      );
    }

    return null; // No action for other users if task is not open
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Task Details</h2>
          <button type="button" onClick={onClose} className="close-btn">×</button>
        </div>
        <div className="modal-body">
          <h3>{task.title}</h3>
          <p className="task-description">{task.description}</p>
          <div className="task-details-grid">
            <div className="detail-item">
              <strong>Reward</strong>
              <span>{task.reward} ARI</span>
            </div>
            <div className="detail-item">
              <strong>Posted by</strong>
              <span>{task.authorName}</span>
            </div>
            {task.status !== 'open' && (
                <div className="detail-item">
                    <strong>Status</strong>
                    <span>{task.status.replace('_', ' ')}</span>
                </div>
            )}
            {task.assigneeName && (
                <div className="detail-item">
                    <strong>Assigned to</strong>
                    <span>{task.assigneeName}</span>
                </div>
            )}
          </div>
          {error && <p className="error-message">{error}</p>}
        </div>
        <div className="modal-actions">
          {renderActionButtons()}
          <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskDetailsModal;
