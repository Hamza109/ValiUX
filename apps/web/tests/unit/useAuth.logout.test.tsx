import type { ReactNode } from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useAuth } from '@/hooks/useAuth';

const mockReplace = vi.fn();
const mockClearAuthSession = vi.fn();
const mockLogoutApi = vi.fn();
const mockLocationHref = vi.fn();

function mockWindowLocationHref() {
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: {
      assign: vi.fn(),
      replace: vi.fn(),
    },
  });
  Object.defineProperty(window.location, 'href', {
    configurable: true,
    set: mockLocationHref,
    get: () => '',
  });
}

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

vi.mock('@/components/auth/AuthProvider', () => ({
  useAuthContext: () => ({
    session: {
      accessToken: 'tok',
      expiresAt: Date.now() + 10000,
      user: { id: '1', email: 'a@b.com', displayName: 'A', roles: [] },
    },
    isAuthenticated: true,
    isLoading: false,
    setAuthSession: vi.fn(),
    clearAuthSession: mockClearAuthSession,
  }),
}));

vi.mock('@/services/auth.service', () => ({
  login: vi.fn(),
  logout: (...args: unknown[]) => mockLogoutApi(...args),
}));

function LogoutTester() {
  const { logout, isLoggingOut } = useAuth();
  return (
    <button type="button" onClick={() => void logout()} disabled={isLoggingOut}>
      Sign out
    </button>
  );
}

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('useAuth.logout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLogoutApi.mockResolvedValue(undefined);
    mockWindowLocationHref();
  });

  it('clears session and redirects on success', async () => {
    renderWithQuery(<LogoutTester />);
    fireEvent.click(screen.getByRole('button', { name: /sign out/i }));
    await waitFor(() => {
      expect(mockLogoutApi).toHaveBeenCalled();
      expect(mockClearAuthSession).toHaveBeenCalled();
      expect(mockLocationHref).toHaveBeenCalledWith('/login?reason=signed_out');
    });
  });

  it('clears session when API throws', async () => {
    mockLogoutApi.mockRejectedValue(new Error('network'));
    renderWithQuery(<LogoutTester />);
    fireEvent.click(screen.getByRole('button', { name: /sign out/i }));
    await waitFor(() => {
      expect(mockClearAuthSession).toHaveBeenCalled();
      expect(mockLocationHref).toHaveBeenCalledWith('/login?reason=signed_out');
    });
  });
});
