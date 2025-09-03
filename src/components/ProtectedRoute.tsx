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

  // Weight operator and Data Entry can access Truck In, Truck Out, QA Panel, and Weight Bridge routes
  if (user.role === 'WEIGHT_OPERATOR' || user.role === 'DATA_ENTRY') {
    const allowedRoutes = ['/truck-in', '/truck-out', '/qa-panel', '/weight-bridge'];
    const isAllowedRoute = allowedRoutes.some(route => 
      location.pathname === route || location.pathname.startsWith(route + '/')
    );
    if (!isAllowedRoute) {
      return <Navigate to="/truck-in" replace />;
    }
  }

  // Accountant can only access Truck In, Truck Out, and PO Comparison routes
  if (user.role === 'ACCOUNTANT') {
    const allowedRoutes = ['/truck-in', '/truck-out', '/po-comparison'];
    const isAllowedRoute = allowedRoutes.some(route => 
      location.pathname === route || location.pathname.startsWith(route + '/')
    );
    if (!isAllowedRoute) {
      return <Navigate to="/truck-in" replace />;
    }
  }

  // Check if user role is allowed
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};
