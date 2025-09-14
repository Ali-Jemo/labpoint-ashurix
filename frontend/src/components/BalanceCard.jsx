import React from 'react';
import { useAuth } from '../context/AuthContext';
import './BalanceCard.css';

const BalanceCard = () => {
  const { currentUser } = useAuth();

  return (
    <div className="balance-card">
      <p className="balance-label">Your Ashurix Balance</p>
      <p className="balance-amount">{currentUser?.balance ?? 0} ARI</p>
    </div>
  );
};

export default BalanceCard;
