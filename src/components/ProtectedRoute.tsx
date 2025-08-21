import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppSelector } from '@/store/hooks';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
  restrictedRoles?: string[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  allowedRoles, 
  restrictedRoles 
}) => {
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const location = useLocation();

  // If not authenticated, redirect to login
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check if user role is restricted
  if (restrictedRoles && restrictedRoles.includes(user.role)) {
    // Brokers can only access All Orders page
    if (user.role === 'BROKER' && location.pathname === '/all-orders') {
      return <>{children}</>;
    }
    // Redirect brokers to All Orders page
    if (user.role === 'BROKER') {
      return <Navigate to="/all-orders" replace />;
    }
  }

  // Weight operator can only access QA Panel routes
  if (user.role === 'WEIGHT_OPERATOR') {
    const isQAPanelRoute = location.pathname === '/qa-panel' || location.pathname.startsWith('/qa-panel/');
    if (!isQAPanelRoute) {
      return <Navigate to="/qa-panel" replace />;
    }
  }

  // Check if user role is allowed
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};
