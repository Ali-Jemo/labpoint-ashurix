import React from 'react';
import './TransactionItem.css';

const TransactionItem = ({ transaction }) => {
  const isPositive = transaction.amount > 0;
  const amountClass = isPositive ? 'positive' : 'negative';
  const amountSign = isPositive ? '+' : '';

  const transactionDate = transaction.createdAt?.toDate()?.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }) || '...';

  return (
    <div className="transaction-item">
      <div className="transaction-info">
        <h4>{transaction.description}</h4>
        <p className="transaction-date">{transactionDate}</p>
      </div>
      <div className={`transaction-amount ${amountClass}`}>
        {amountSign}{transaction.amount} ARI
      </div>
    </div>
  );
};

export default TransactionItem;
