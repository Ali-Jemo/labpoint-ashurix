import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import BalanceCard from '../components/BalanceCard';
import TransactionItem from '../components/TransactionItem';
import SendAriModal from '../components/SendAriModal';
import LoadingSpinner from '../components/LoadingSpinner'; // Import LoadingSpinner
import './Wallet.css';

const Wallet = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showSendModal, setShowSendModal] = useState(false);
  const { currentUser } = useAuth();

  useEffect(() => {
    if (!currentUser) return;

    setLoading(true);
    const transQuery = query(
      collection(db, 'transactions'),
      where('userId', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(transQuery, (querySnapshot) => {
      const userTransactions = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTransactions(userTransactions);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  const handleReceiveAri = () => {
    alert(`To receive ARI, share your Telegram ID: ${currentUser.telegramId} or username: @${currentUser.username}`);
  };

  return (
    <div className="wallet-page">
      <h1>Wallet</h1>
      <BalanceCard />

      <div className="wallet-actions">
        <button onClick={() => setShowSendModal(true)} className="btn-primary">
          Send ARI
        </button>
        <button onClick={handleReceiveAri} className="btn-secondary">
          Receive ARI
        </button>
      </div>

      <div className="transactions-history">
        <h3>Recent Transactions</h3>
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
            <LoadingSpinner size={40} />
          </div>
        )}
        {!loading && transactions.length === 0 && (
          <div className="empty-state">
            <p>No transactions yet.</p>
          </div>
        )}
        {!loading && transactions.length > 0 && (
          <div className="transaction-list">
              {transactions.map(tx => (
                  <TransactionItem key={tx.id} transaction={tx} />
              ))}
          </div>
        )}
      </div>

      {showSendModal && <SendAriModal onClose={() => setShowSendModal(false)} />} 
    </div>
  );
};

export default Wallet;
