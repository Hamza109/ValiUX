import { describe, it, expect, vi } from 'vitest';
import { getMe } from '@/services/auth.service';

vi.mock('@/services/api', () => ({
  api: {
    get: vi.fn().mockResolvedValue({
      data: {
        success: true,
        data: {
          id: 'u1',
          email: 'a@b.com',
          displayName: 'Test User',
          roles: ['user'],
        },
      },
    }),
  },
  unwrap: <T>(response: { data: { data: T } }) => response.data.data,
}));

describe('auth.service.getMe', () => {
  it('unwraps user profile from API response', async () => {
    const profile = await getMe();
    expect(profile).toEqual({
      id: 'u1',
      email: 'a@b.com',
      displayName: 'Test User',
      roles: ['user'],
    });
  });
});
