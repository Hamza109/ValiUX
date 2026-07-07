'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { clearSession, getSession, setSession, type StoredSession } from '@/lib/auth-storage';

interface AuthContextValue {
  session: StoredSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuthSession: (session: StoredSession) => void;
  clearAuthSession: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<StoredSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setSessionState(getSession());
    setIsLoading(false);
  }, []);

  const setAuthSession = useCallback((next: StoredSession) => {
    setSession(next);
    setSessionState(next);
  }, []);

  const clearAuthSession = useCallback(() => {
    clearSession();
    setSessionState(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      isAuthenticated: !!session,
      isLoading,
      setAuthSession,
      clearAuthSession,
    }),
    [session, isLoading, setAuthSession, clearAuthSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext must be used within AuthProvider');
  return ctx;
}
