import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Onboarding.css';

const Onboarding = () => {
  const { currentUser, telegramLogin } = useAuth();

  const handleLogin = async () => {
    console.log('[Onboarding] handleLogin button clicked.');
    try {
      await telegramLogin();
    } catch (error) {
      console.error("Login failed", error);
      alert("Login failed. Please try again.");
    }
  };

  // If user is already logged in, redirect them to the dashboard
  if (currentUser) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="onboarding-container">
      <div className="logo-section">
        <h1>LabPoint</h1>
        <p className="subtitle">Ashurix (ARI)</p>
      </div>
      <div className="description-card">
        <h2>Welcome to the new student economy</h2>
        <p>A skill and effort-based economy designed for the university environment.</p>
      </div>
      <button onClick={handleLogin} className="btn-primary">
        <span>Open LabPoint</span>
      </button>
    </div>
  );
};

export default Onboarding;
