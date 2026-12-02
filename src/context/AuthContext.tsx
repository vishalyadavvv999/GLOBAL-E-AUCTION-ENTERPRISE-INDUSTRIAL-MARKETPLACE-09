import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, UserRole } from '../types';
import { authService, LoginPayload, RegisterPayload } from '../services/authService';
import { API_CONFIG } from '../services/apiClient';
import { INITIAL_USERS } from '../data/mockUsers';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  switchDemoRole: (role: UserRole) => void;
  updateProfile: (updates: Partial<User>) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    authService.getCurrentSession().then((saved) => {
      if (active) {
        setUser(saved);
        setIsLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const persistSession = (token: string, nextUser: User) => {
    localStorage.setItem(API_CONFIG.tokenStorageKey, token);
    localStorage.setItem(API_CONFIG.userStorageKey, JSON.stringify(nextUser));
    setUser(nextUser);
  };

  const login = async (payload: LoginPayload): Promise<User> => {
    const res = await authService.login(payload);
    persistSession(res.token, res.user);
    return res.user;
  };

  const register = async (payload: RegisterPayload): Promise<User> => {
    const res = await authService.register(payload);
    persistSession(res.token, res.user);
    return res.user;
  };

  const switchDemoRole = (role: UserRole) => {
    const target = INITIAL_USERS.find((u) => u.role === role) || INITIAL_USERS[0];
    const demoToken = btoa(
      JSON.stringify({ sub: target.id, role: target.role, demo: true, iat: Date.now() })
    );
    persistSession(demoToken, target);
  };

  const updateProfile = (updates: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...updates };
      localStorage.setItem(API_CONFIG.userStorageKey, JSON.stringify(updated));
      return updated;
    });
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        register,
        switchDemoRole,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
