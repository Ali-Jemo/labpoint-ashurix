import React, { useState } from 'react';
import { doc, collection, query, where, getDocs, runTransaction, serverTimestamp, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from './LoadingSpinner'; // Import LoadingSpinner
import './SendAriModal.css';

const SendAriModal = ({ onClose }) => {
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { currentUser } = useAuth();

  const handleSend = async (e) => {
    e.preventDefault();
    setError('');

    const parsedAmount = parseInt(amount, 10);

    if (!recipient || isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid recipient and amount.');
      return;
    }

    if (parsedAmount > currentUser.balance) {
      setError('Insufficient balance.');
      return;
    }

    setLoading(true);

    try {
      // 1. Find recipient
      let recipientQuery;
      if (recipient.startsWith('@')) {
        const username = recipient.substring(1);
        recipientQuery = query(collection(db, 'users'), where('username', '==', username));
      } else {
        // Assuming recipient is a Telegram ID if not a username
        recipientQuery = query(collection(db, 'users'), where('telegramId', '==', parseInt(recipient)));
      }

      const recipientSnapshot = await getDocs(recipientQuery);

      if (recipientSnapshot.empty) {
        setError('Recipient not found.');
        setLoading(false);
        return;
      }

      const recipientDoc = recipientSnapshot.docs[0];
      const recipientData = recipientDoc.data();
      const recipientId = recipientDoc.id;

      if (recipientId === currentUser.uid) {
        setError('Cannot send ARI to yourself.');
        setLoading(false);
        return;
      }

      // 2. Perform transaction
      const senderRef = doc(db, 'users', currentUser.uid);
      const recipientRef = doc(db, 'users', recipientId);

      await runTransaction(db, async (transaction) => {
        const senderDoc = await transaction.get(senderRef);
        const currentSenderBalance = senderDoc.data().balance;

        if (currentSenderBalance < parsedAmount) {
          throw new Error('Insufficient balance during transaction.');
        }

        // Update sender
        transaction.update(senderRef, {
          balance: currentSenderBalance - parsedAmount,
          totalSpent: (senderDoc.data().totalSpent || 0) + parsedAmount,
        });

        // Update recipient
        transaction.update(recipientRef, {
          balance: (recipientData.balance || 0) + parsedAmount,
          totalEarned: (recipientData.totalEarned || 0) + parsedAmount,
        });
      });

      // 3. Record transactions (outside the main balance transaction)
      await addDoc(collection(db, 'transactions'), {
        userId: currentUser.uid,
        type: 'transfer_sent',
        amount: -parsedAmount,
        description: `Sent to ${recipientData.firstName} (${recipient}): ${note || 'ARI Transfer'}`,
        relatedUserId: recipientId,
        createdAt: serverTimestamp(),
      });

      await addDoc(collection(db, 'transactions'), {
        userId: recipientId,
        type: 'transfer_received',
        amount: parsedAmount,
        description: `Received from ${currentUser.firstName} (${currentUser.username}): ${note || 'ARI Transfer'}`,
        relatedUserId: currentUser.uid,
        createdAt: serverTimestamp(),
      });

      // 4. Create notification for recipient
      await addDoc(collection(db, 'notifications'), {
        userId: recipientId,
        type: 'transfer_received',
        title: 'ARI Received!',
        message: `${currentUser.firstName} sent you ${parsedAmount} ARI.`, // Use currentUser.firstName
        read: false,
        createdAt: serverTimestamp(),
      });

      alert('ARI sent successfully!');
      onClose(); // Close modal on success

    } catch (err) {
      console.error("Error sending ARI:", err);
      setError(err.message || 'Failed to send ARI. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Send ARI</h2>
          <button onClick={onClose} className="close-btn">×</button>
        </div>
        <form onSubmit={handleSend} className="modal-form">
          <div className="form-group">
            <label htmlFor="recipient">Recipient (Username or Telegram ID)</label>
            <input
              id="recipient"
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="@username or 12345678"
            />
          </div>
          <div className="form-group">
            <label htmlFor="amount">Amount (ARI)</label>
            <input
              id="amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min="1"
            />
          </div>
          <div className="form-group">
            <label htmlFor="note">Note (Optional)</label>
            <input
              id="note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., For helping with..."
            />
          </div>
          {error && <p className="error-message">{error}</p>}
          <div className="modal-actions">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <LoadingSpinner size={20} color="white" /> : 'Send'}
            </button>
            <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SendAriModal;
