import React from 'react';
import './LoadingSpinner.css';

const LoadingSpinner = ({ size = 20, color = 'currentColor' }) => {
  return (
    <div 
      className="loading-spinner" 
      style={{ width: size, height: size, borderTopColor: color }}
    ></div>
  );
};

export default LoadingSpinner;
