'use client';

import { useEffect, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { LoginForm } from '@/components/auth/LoginForm';
import { useAuthContext } from '@/components/auth/AuthProvider';
import { getLoginMessage } from '@/lib/auth-messages';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';

export default function LoginPageContent() {
  const { isAuthenticated, isLoading } = useAuthContext();
  const router = useRouter();
  const searchParams = useSearchParams();
  const infoMessage = useMemo(
    () => getLoginMessage(searchParams.get('reason')),
    [searchParams],
  );

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/dashboard');
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading || isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-sunken">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-surface-sunken">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 lg:flex-col lg:justify-between bg-ink-950 p-12 text-white relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-5">
          <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M0 40L40 0H20L0 20M40 40V20L20 40" stroke="currentColor" strokeWidth="1" fill="none" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid-pattern)" />
          </svg>
        </div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-bold text-white shadow-lg shadow-brand-500/30">
              UX
            </div>
            <span className="text-2xl font-bold tracking-tight">ValiUx</span>
          </div>
        </div>

        <div className="relative z-10 max-w-lg">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl mb-6">
            Design intelligence for modern teams.
          </h1>
          <p className="text-lg text-ink-300">
            Automate your UX validation process. Catch inconsistencies, accessibility issues, and usability flaws before they reach production.
          </p>
        </div>
        
        <div className="relative z-10 text-sm text-ink-500">
          &copy; {new Date().getFullYear()} ValiUx. All rights reserved.
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex w-full flex-col justify-center px-4 py-12 sm:px-6 lg:w-1/2 lg:px-20 xl:px-24">
        <div className="mx-auto w-full max-w-sm lg:max-w-md">
          <div className="lg:hidden mb-10 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-bold text-white shadow-lg shadow-brand-500/30">
              UX
            </div>
            <span className="text-xl font-bold tracking-tight text-ink-900">ValiUx</span>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-bold tracking-tight text-ink-900">Welcome back</h2>
            <p className="mt-2 text-sm text-ink-500">
              Sign in to your account to continue to the dashboard.
            </p>
          </div>

          {infoMessage ? (
            <div className="mb-6">
              <Alert tone="info" title="Notice">
                {infoMessage}
              </Alert>
            </div>
          ) : null}

          <Card className="p-6 sm:p-8">
            <LoginForm />
          </Card>
        </div>
      </div>
    </div>
  );
}
