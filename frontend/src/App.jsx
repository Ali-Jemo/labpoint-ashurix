import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AnimatePresence, motion } from 'framer-motion';

import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Dashboard from './pages/Dashboard';
import Wallet from './pages/Wallet';
import Profile from './pages/Profile';
import Onboarding from './pages/Onboarding';
import TaskMarket from './pages/TaskMarket';
import CreateTask from './pages/CreateTask';
import Leaderboard from './pages/Leaderboard';
import Settings from './pages/Settings';
import Notifications from './pages/Notifications';

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <Router>
          <AnimatedRoutes /> {/* New component to handle animations */}
        </Router>
      </ThemeProvider>
    </AuthProvider>
  );
}

// New component to wrap Routes with AnimatePresence
function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public Route for Login/Onboarding */}
        <Route path="/login" element={<Onboarding />} />

        {/* Protected Routes for the main app */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="wallet" element={<Wallet />} />
            <Route path="profile" element={<Profile />} />
            <Route path="tasks" element={<TaskMarket />} />
            <Route path="create-task" element={<CreateTask />} />
            <Route path="leaderboard" element={<Leaderboard />} />
            <Route path="settings" element={<Settings />} />
            <Route path="notifications" element={<Notifications />} />
          </Route>
        </Route>
      </Routes>
    </AnimatePresence>
  );
}

export default App;
