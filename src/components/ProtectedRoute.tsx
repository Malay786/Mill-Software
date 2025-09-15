import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { logout } from '@/store/slices/authSlice';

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
  const dispatch = useAppDispatch();

  // Check token validity on component mount and periodically
  useEffect(() => {
    const checkTokenValidity = () => {
      const accessToken = localStorage.getItem('access_token');
      if (accessToken) {
        try {
          const tokenPayload = JSON.parse(atob(accessToken.split('.')[1]));
          const currentTime = Math.floor(Date.now() / 1000);

          // Check if token is expired
          if (tokenPayload.exp && tokenPayload.exp < currentTime) {
            // Token expired, dispatch logout
            dispatch(logout());
            return false;
          }
        } catch (error) {
          console.error('Error decoding token:', error);
          dispatch(logout());
          return false;
        }
      } else if (isAuthenticated) {
        // No token but authenticated state, logout
        dispatch(logout());
        return false;
      }
      return true;
    };

    // Check immediately
    checkTokenValidity();

    // Set up periodic checks every 30 seconds
    const interval = setInterval(checkTokenValidity, 30000);

    return () => clearInterval(interval);
  }, [dispatch, isAuthenticated]);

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

  // Weight operator can access Truck In, Truck Out, QA Panel, and Weight Bridge routes
  if (user.role === 'WEIGHT_OPERATOR') {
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
