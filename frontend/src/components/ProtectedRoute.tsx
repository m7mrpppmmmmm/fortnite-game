import React, { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface ProtectedRouteProps {
  children: ReactNode;
  requireAuth?: boolean;
  requireRegistered?: boolean;
  redirectTo?: string;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, requireAuth = true, requireRegistered = false, redirectTo = '/login' }) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <div style={{ width: '100vw', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>;
  if (requireAuth && !isAuthenticated) return <Navigate to={redirectTo} replace />;
  if (requireRegistered && user?.is_guest) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

export default ProtectedRoute;
