import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { BrandLogo } from '@/components/common/Shared';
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
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background">
        <BrandLogo size="md" />
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <span>Verifying session…</span>
        </div>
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
