import { describe, it, expect } from 'vitest';
import { getLoginMessage } from '@/lib/auth-messages';

describe('getLoginMessage', () => {
  it('returns signed_out message', () => {
    expect(getLoginMessage('signed_out')).toBe('You have been signed out.');
  });

  it('returns auth_required message', () => {
    expect(getLoginMessage('auth_required')).toBe('Please sign in to continue.');
  });

  it('returns null for unknown reason', () => {
    expect(getLoginMessage('unknown')).toBeNull();
    expect(getLoginMessage(null)).toBeNull();
  });
});
