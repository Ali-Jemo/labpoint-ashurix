import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, serverTimestamp, doc, runTransaction } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner'; // Import LoadingSpinner
import './CreateTask.css';

const POST_FEE = 2; // Should come from a config file later

const CreateTask = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [reward, setReward] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    // Validation
    if (!title || !description || !reward) {
      setError('Please fill in all fields.');
      return;
    }
    const rewardNum = parseInt(reward, 10);
    if (isNaN(rewardNum) || rewardNum <= 0) {
      setError('Please enter a valid reward amount.');
      return;
    }

    const totalCost = rewardNum + POST_FEE;
    if (currentUser.balance < totalCost) {
        setError(`Insufficient balance. You need ${totalCost} ARI (includes ${POST_FEE} ARI fee).`);
        return;
    }

    setLoading(true);

    try {
      const userRef = doc(db, 'users', currentUser.uid);

      // Use a transaction to ensure atomicity
      await runTransaction(db, async (transaction) => {
        const userDoc = await transaction.get(userRef);
        if (!userDoc.exists() || userDoc.data().balance < totalCost) {
          throw new Error("Insufficient balance.");
        }

        // 1. Add the new task
        const taskDocRef = await addDoc(collection(db, 'tasks'), {
            title,
            description,
            reward: rewardNum,
            authorId: currentUser.uid,
            authorName: currentUser.firstName,
            authorUsername: currentUser.username,
            authorReputation: currentUser.reputation,
            status: 'open',
            assigneeId: null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        });

        // 2. Update user's balance
        const newBalance = userDoc.data().balance - totalCost;
        transaction.update(userRef, { balance: newBalance });

        // 3. Record the transaction
        // Note: Transactions can't be created inside a runTransaction in the same way.
        // We will create it after the transaction is successful.
      });

      // Create transaction doc after the main transaction succeeds
      await addDoc(collection(db, 'transactions'), {
          userId: currentUser.uid,
          type: 'task_posted',
          amount: -totalCost,
          description: `Posted task: ${title}`,
          status: 'completed',
          createdAt: serverTimestamp()
      });

      alert('Task published successfully!');
      navigate('/tasks'); // Navigate to task market

    } catch (err) {
      console.error("Error publishing task: ", err);
      setError(err.message || 'Failed to publish task. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-task-page">
      <h1>Post a New Task</h1>
      <form onSubmit={handleSubmit} className="create-task-form">
        <div className="form-group">
          <label htmlFor="title">Title</label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Help with calculus homework"
          />
        </div>
        <div className="form-group">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            rows="5"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the task in detail..."
          />
        </div>
        <div className="form-group">
          <label htmlFor="reward">Reward (ARI)</label>
          <input
            id="reward"
            type="number"
            value={reward}
            onChange={(e) => setReward(e.target.value)}
            placeholder="e.g., 50"
          />
          <p className="form-hint">A {POST_FEE} ARI fee will be added for posting.</p>
        </div>
        {error && <p className="error-message">{error}</p>}
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? <LoadingSpinner size={20} color="white" /> : 'Publish Task'}
        </button>
      </form>
    </div>
  );
};

export default CreateTask;
