import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '@/services/AuthService';
import type { UserData, AuthResponse } from '@/shared/types';

interface AuthContextType {
  user: UserData | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string, confirmPassword: string) => Promise<void>;
  guestLogin: () => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<UserData | null>(authService.getStoredUser());
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(authService.isAuthenticated());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      setIsLoading(true);
      try {
        const token = authService.getStoredToken();
        if (token) {
          const currentUser = await authService.getCurrentUser();
          if (!mounted) return;
          setUser(currentUser);
          setIsAuthenticated(true);
        } else {
          setUser(null);
          setIsAuthenticated(false);
        }
      } catch (err: any) {
        console.warn('Auto-login failed', err?.message);
        authService.clearAuthData();
        setUser(null);
        setIsAuthenticated(false);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    init();
    return () => {
      mounted = false;
    };
  }, []);

  const login = async (username: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const resp: AuthResponse = await authService.login({ username, password });
      setUser(resp.user ?? null);
      setIsAuthenticated(true);
      navigate('/menu');
    } catch (err: any) {
      setError(err?.message || 'Login failed');
      setIsAuthenticated(false);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (username: string, email: string, password: string, confirmPassword: string) => {
    setIsLoading(true);
    setError(null);
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      setIsLoading(false);
      throw new Error('Passwords do not match');
    }
    try {
      const resp: AuthResponse = await authService.register({ username, email, password, confirm_password: confirmPassword });
      setUser(resp.user ?? null);
      setIsAuthenticated(true);
      navigate('/menu');
    } catch (err: any) {
      setError(err?.message || 'Registration failed');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const guestLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const resp: AuthResponse = await authService.guestLogin();
      setUser(resp.user ?? null);
      setIsAuthenticated(true);
      navigate('/menu');
    } catch (err: any) {
      setError(err?.message || 'Guest login failed');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setIsAuthenticated(false);
      setError(null);
      setIsLoading(false);
      navigate('/login');
    }
  };

  const clearError = () => setError(null);

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    error,
    login,
    register,
    guestLogin,
    logout,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export default AuthContext;
