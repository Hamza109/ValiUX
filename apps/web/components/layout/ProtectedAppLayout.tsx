'use client';

import type { ReactNode } from 'react';
import { RouteGuard } from '@/components/auth/RouteGuard';
import { AppShell } from '@/components/dashboard/AppShell';
import { useAuth } from '@/hooks/useAuth';

export function ProtectedAppLayout({ children }: { children: ReactNode }) {
  const { user, logout, isLoggingOut } = useAuth();

  return (
    <RouteGuard>
      <AppShell
        userEmail={user?.email}
        userDisplayName={user?.displayName}
        onSignOut={() => void logout()}
        isSigningOut={isLoggingOut}
      >
        <div className="mx-auto max-w-6xl">{children}</div>
      </AppShell>
    </RouteGuard>
  );
}
