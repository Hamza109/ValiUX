'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/Button';

const NAV_ITEMS = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    match: (path: string) => path === '/dashboard',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden>
        <path
          d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    href: '/validations',
    label: 'Validations',
    match: (path: string) => path.startsWith('/validations'),
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden>
        <path
          d="M9 12.5 11 14.5 15 10.5M7.2 4.5h9.6c1.12 0 1.68 0 2.108.218a2 2 0 0 1 .874.874C20 6.02 20 6.58 20 7.7v8.6c0 1.12 0 1.68-.218 2.108a2 2 0 0 1-.874.874C18.48 19 17.92 19 16.8 19H7.2c-1.12 0-1.68 0-2.108-.218a2 2 0 0 1-.874-.874C4 17.98 4 17.42 4 16.3V7.7c0-1.12 0-1.68.218-2.108a2 2 0 0 1 .874-.874C5.52 4.5 6.08 4.5 7.2 4.5Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    href: '/settings',
    label: 'Settings',
    match: (path: string) => path.startsWith('/settings'),
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden>
        <path
          d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
] as const;

function getPageTitle(pathname: string): string {
  if (pathname === '/dashboard') return 'Dashboard';
  if (pathname.startsWith('/validations')) return 'Validations';
  if (pathname.startsWith('/reports')) return 'Reports';
  if (pathname.startsWith('/settings')) return 'Settings';
  return 'ValiUx';
}

interface AppShellProps {
  children: ReactNode;
  userEmail?: string;
  userDisplayName?: string;
  onSignOut: () => void;
  isSigningOut: boolean;
}

function NavLink({
  href,
  label,
  icon,
  isActive,
  compact = false,
}: {
  href: string;
  label: string;
  icon: ReactNode;
  isActive: boolean;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={isActive ? 'page' : undefined}
      className={`flex items-center gap-3 rounded-control text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
        compact
          ? `flex-col gap-1 px-2 py-2 text-xs ${isActive ? 'text-brand-600' : 'text-ink-500 hover:text-ink-700'}`
          : `px-3 py-2.5 ${isActive ? 'bg-brand-600/20 text-white shadow-inner ring-1 ring-inset ring-brand-500/30' : 'text-ink-400 hover:bg-white/5 hover:text-white'}`
      }`}
    >
      {icon}
      <span>{label}</span>
    </Link>
  );
}

export function AppShell({
  children,
  userEmail,
  userDisplayName,
  onSignOut,
  isSigningOut,
}: AppShellProps) {
  const pathname = usePathname();
  const pageTitle = getPageTitle(pathname);

  return (
    <div className="dashboard-shell flex min-h-screen">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/10 bg-ink-950 text-ink-300 lg:flex">
        <div className="border-b border-white/10 px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-bold text-white shadow-lg shadow-brand-500/30">
              UX
            </div>
            <div>
              <p className="text-sm font-semibold text-white">ValiUx</p>
              <p className="text-xs text-ink-400">Design intelligence</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              label={item.label}
              icon={item.icon}
              isActive={item.match(pathname)}
            />
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="rounded-control bg-white/5 px-3 py-3">
            <p className="truncate text-sm font-medium text-white">{userDisplayName ?? 'User'}</p>
            <p className="truncate text-xs text-ink-400">{userEmail}</p>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 border-b border-ink-200/70 bg-surface/80 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-xs font-bold text-white lg:hidden">
                UX
              </div>
              <h1 className="truncate text-lg font-semibold text-ink-900">{pageTitle}</h1>
            </div>

            <div className="flex shrink-0 items-center gap-4">
              <div className="hidden items-center gap-3 sm:flex pr-4 border-r border-ink-200">
                <div className="flex flex-col items-end">
                  <span className="text-sm font-semibold text-ink-900 leading-none">{userDisplayName ?? 'User'}</span>
                  <span className="text-xs text-ink-500 mt-1">{userEmail}</span>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700 ring-1 ring-inset ring-brand-200">
                  {userDisplayName ? userDisplayName.charAt(0).toUpperCase() : userEmail ? userEmail.charAt(0).toUpperCase() : 'U'}
                </div>
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={onSignOut}
                isLoading={isSigningOut}
                loadingLabel="Signing out…"
                className="hidden sm:flex"
              >
                Sign out
              </Button>

              <button
                type="button"
                onClick={onSignOut}
                disabled={isSigningOut}
                className="flex h-9 w-9 items-center justify-center rounded-control text-ink-500 hover:bg-ink-100 hover:text-ink-900 sm:hidden"
                aria-label="Sign out"
              >
                {isSigningOut ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink-400 border-t-transparent" />
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden>
                    <path d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l3 3m0 0l-3 3m3-3H9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <nav
            className="flex justify-around border-t border-ink-200/70 px-2 py-2 lg:hidden"
            aria-label="Mobile navigation"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                label={item.label}
                icon={item.icon}
                isActive={item.match(pathname)}
                compact
              />
            ))}
          </nav>
        </header>

        <main className="dashboard-main flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <div key={pathname} className="animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
