import { LocalCredentialsAuthAdapter } from '../../../src/modules/auth/adapters/local-credentials.adapter';
import * as bcrypt from 'bcryptjs';

describe('LocalCredentialsAuthAdapter', () => {
  const hash = bcrypt.hashSync('password123', 10);
  const userRepo = {
    findByEmailWithRoles: jest.fn(),
  };
  let adapter: LocalCredentialsAuthAdapter;

  beforeEach(() => {
    adapter = new LocalCredentialsAuthAdapter(userRepo as never);
    jest.clearAllMocks();
  });

  it('returns user when password matches', async () => {
    userRepo.findByEmailWithRoles.mockResolvedValue({
      passwordHash: hash,
      status: 'active',
      userRoles: [{ role: { name: 'user' } }],
    });
    const result = await adapter.authenticate({ email: 'a@b.com', password: 'password123' });
    expect(result?.roles).toEqual(['user']);
  });

  it('returns null for wrong password', async () => {
    userRepo.findByEmailWithRoles.mockResolvedValue({ passwordHash: hash, status: 'active', userRoles: [] });
    const result = await adapter.authenticate({ email: 'a@b.com', password: 'wrong' });
    expect(result).toBeNull();
  });

  it('returns null for inactive user', async () => {
    userRepo.findByEmailWithRoles.mockResolvedValue({ passwordHash: hash, status: 'inactive', userRoles: [] });
    const result = await adapter.authenticate({ email: 'a@b.com', password: 'password123' });
    expect(result).toBeNull();
  });
});
