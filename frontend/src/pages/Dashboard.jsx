import React from 'react';
import Header from '../components/Header';
import BalanceCard from '../components/BalanceCard';
import QuickActions from '../components/QuickActions';
import TaskList from '../components/TaskList';
import './Dashboard.css';

const Dashboard = () => {
  return (
    <div className="dashboard-page">
      <Header />
      <div className="dashboard-content">
        <BalanceCard />
        <QuickActions />
        <div className="tasks-section">
          <h2>My Tasks &amp; Activities</h2>
          <TaskList />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
