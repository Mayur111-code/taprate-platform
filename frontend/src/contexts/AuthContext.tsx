import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, getToken, setToken } from '@/lib/api';
import type { Business, User } from '@/lib/types';

interface AuthContextValue {
  user: User | null;
  business: Business | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<{ user: User; business: Business | null }>;
  adminLogin: (email: string, password: string) => Promise<{ user: User }>;
  register: (payload: {
    name: string;
    email: string;
    phone?: string;
    password: string;
    businessName?: string;
    category?: string;
  }) => Promise<{ user: User; business: Business; devVerificationUrl?: string }>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  setBusiness: (b: Business | null) => void;
  setUser: (u: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const clearSession = useCallback(() => {
    setToken(null);
    setUser(null);
    setBusiness(null);
    queryClient.clear();
  }, [queryClient]);

  const refreshAuth = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setBusiness(null);
      setIsLoading(false);
      return;
    }
    try {
      const res = await api.get<{ data: { user: User; business: Business | null } }>('/auth/me');
      setUser(res.data.user);
      setBusiness(res.data.business);
    } catch {
      clearSession();
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshAuth();
    const handleUnauth = () => {
      clearSession();
    };
    window.addEventListener('vistar:unauthorized', handleUnauth);
    return () => window.removeEventListener('vistar:unauthorized', handleUnauth);
  }, [refreshAuth, clearSession]);

  const login = async (email: string, password: string) => {
    const res = await api.post<{ data: { token: string; user: User; business: Business | null } }>(
      '/auth/login',
      { email, password },
      true
    );
    queryClient.clear();
    setToken(res.data.token);
    setUser(res.data.user);
    setBusiness(res.data.business);
    return { user: res.data.user, business: res.data.business };
  };

  const adminLogin = async (email: string, password: string) => {
    const res = await api.post<{ data: { token: string; user: User; business: null } }>(
      '/auth/admin/login',
      { email, password },
      true
    );
    queryClient.clear();
    setToken(res.data.token);
    setUser(res.data.user);
    setBusiness(null);
    return { user: res.data.user };
  };

  const register = async (payload: {
    name: string;
    email: string;
    phone?: string;
    password: string;
    businessName?: string;
    category?: string;
  }) => {
    const res = await api.post<{
      data: { token: string; user: User; business: Business; devVerificationUrl?: string };
    }>('/auth/register', payload, true);
    queryClient.clear();
    setToken(res.data.token);
    setUser(res.data.user);
    setBusiness(res.data.business);
    return {
      user: res.data.user,
      business: res.data.business,
      devVerificationUrl: res.data.devVerificationUrl,
    };
  };

  const logout = async () => {
    try {
      if (getToken()) await api.post('/auth/logout');
    } catch {
      // proceed clearing local state regardless
    } finally {
      clearSession();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        business,
        isLoading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'super_admin',
        login,
        adminLogin,
        register,
        logout,
        refreshAuth,
        setBusiness,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
