import { describe, it, expect } from 'vitest';
import { getSession, setSession, clearSession } from '@/lib/auth-storage';

describe('auth-storage', () => {
  it('stores and retrieves session', () => {
    clearSession();
    setSession({
      accessToken: 'tok',
      expiresAt: Date.now() + 86400000,
      user: { id: '1', email: 'a@b.com', displayName: 'Test', roles: ['user'] },
    });
    expect(getSession()?.accessToken).toBe('tok');
    clearSession();
    expect(getSession()).toBeNull();
  });
});
