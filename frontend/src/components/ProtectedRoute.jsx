import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-gray-50">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles) {
    const isPlatformAdmin = user.role === 'PLATFORM_ADMIN';
    // PLATFORM_ADMIN has authority to access both PLATFORM_ADMIN and ADMIN routes
    const isAllowed = allowedRoles.includes(user.role) || (isPlatformAdmin && allowedRoles.includes('ADMIN'));

    if (!isAllowed) {
      return <Navigate to={isPlatformAdmin ? '/platform-admin/dashboard' : '/dashboard'} replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
