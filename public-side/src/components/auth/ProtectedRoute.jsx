import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="min-h-[65vh] bg-[#FAF9F6] flex items-center justify-center px-4 py-16">
        <div className="text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-secondary-light border border-accent/20 flex items-center justify-center text-primary animate-pulse">
            <Lock className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-brandText-muted">
            Verifying your account session...
          </p>
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};
