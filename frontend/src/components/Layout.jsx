import React from 'react';
import { Outlet } from 'react-router-dom';
import { motion } from 'framer-motion'; // Import motion
import BottomNav from './BottomNav';
import './Layout.css';

const Layout = () => {
  return (
    <div className="app-container">
      <main className="main-content">
        <motion.div
          initial={{ opacity: 0, x: 100 }} // Start from right, faded
          animate={{ opacity: 1, x: 0 }}    // Animate to fully visible, no x offset
          exit={{ opacity: 0, x: -100 }}   // Exit to left, faded
          transition={{ duration: 0.3 }}   // Animation duration
          style={{ width: '100%', height: '100%' }} // Ensure it takes full space
        >
          <Outlet />
        </motion.div>
      </main>
      <BottomNav />
    </div>
  );
};

export default Layout;