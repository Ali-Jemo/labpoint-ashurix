import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = () => {
  const { currentUser } = useAuth();

  console.log('[ProtectedRoute] Rendering. Current user:', currentUser);

  if (!currentUser) {
    console.log('[ProtectedRoute] No user found. Redirecting to /login.');
    return <Navigate to="/login" replace />;
  }

  console.log('[ProtectedRoute] User found. Allowing access.');
  return <Outlet />;
};

export default ProtectedRoute;