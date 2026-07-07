'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { useAuthContext } from '@/components/auth/AuthProvider';
import { login as loginApi, logout as logoutApi } from '@/services/auth.service';
import { getErrorMessage } from '@/services/api';

export function useAuth() {
  const { session, isAuthenticated, isLoading, setAuthSession, clearAuthSession } =
    useAuthContext();
  const router = useRouter();
  const loginInFlight = useRef(false);
  const logoutInFlight = useRef(false);

  const loginMutation = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      loginApi({ email, password }),
    onSuccess: (data) => {
      setAuthSession({
        accessToken: data.accessToken,
        expiresAt: Date.now() + data.expiresIn * 1000,
        user: {
          id: data.user.id,
          email: data.user.email,
          displayName: data.user.displayName,
          roles: data.user.roles,
        },
      });
      router.replace('/dashboard');
    },
  });

  const logoutMutation = useMutation({
    mutationFn: logoutApi,
  });

  const login = async (email: string, password: string) => {
    if (loginInFlight.current || loginMutation.isPending) return;
    loginInFlight.current = true;
    try {
      await loginMutation.mutateAsync({ email, password });
    } finally {
      loginInFlight.current = false;
    }
  };

  const logout = async () => {
    if (logoutInFlight.current || logoutMutation.isPending) return;
    logoutInFlight.current = true;
    try {
      await logoutMutation.mutateAsync();
    } catch {
      // Client-first: clear session even when API fails (FR-010)
    } finally {
      clearAuthSession();
      if (typeof window !== 'undefined') {
        window.location.href = '/login?reason=signed_out';
      } else {
        router.replace('/login?reason=signed_out');
      }
      logoutInFlight.current = false;
    }
  };

  return {
    session,
    user: session?.user ?? null,
    isAuthenticated,
    isLoading,
    isPending: loginMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
    error: loginMutation.error ? getErrorMessage(loginMutation.error, 'Invalid email or password') : null,
    login,
    logout,
    resetError: loginMutation.reset,
  };
}
