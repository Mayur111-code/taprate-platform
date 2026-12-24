import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { UserRole } from '@/lib/types';

export function ProtectedRoute({
  children,
  allowedRoles,
  redirectTo,
}: {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  redirectTo?: string;
}) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <p className="text-xs text-muted-foreground">Verifying session…</p>
      </div>
    );
  }

  const isAdminRoute =
    location.pathname.startsWith('/admin') ||
    (allowedRoles?.length === 1 && allowedRoles[0] === 'super_admin');

  if (!isAuthenticated || !user) {
    const loginPath = redirectTo || (isAdminRoute ? '/admin/login' : '/login');
    return <Navigate to={loginPath} state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <Navigate
        to={user.role === 'super_admin' ? '/admin/dashboard' : '/dashboard'}
        replace
      />
    );
  }

  return <>{children}</>;
}
