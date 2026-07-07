import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { TokenRevocationRepository } from '../../../src/infrastructure/database/repositories/token-revocation.repository';
import { TokenRevocation } from '../../../src/infrastructure/database/entities/token-revocation.entity';

describe('TokenRevocationRepository', () => {
  let repository: TokenRevocationRepository;
  const mockRepo = {
    save: jest.fn(),
    count: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TokenRevocationRepository,
        { provide: getRepositoryToken(TokenRevocation), useValue: mockRepo },
      ],
    }).compile();
    repository = module.get(TokenRevocationRepository);
    jest.clearAllMocks();
  });

  it('revokes a token by jti', async () => {
    const expiresAt = new Date('2026-07-04T00:00:00Z');
    await repository.revoke('jti-1', 'user-1', expiresAt);
    expect(mockRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        jti: 'jti-1',
        userId: 'user-1',
        expiresAt,
      }),
    );
  });

  it('returns true when jti is revoked', async () => {
    mockRepo.count.mockResolvedValue(1);
    await expect(repository.isRevoked('jti-1')).resolves.toBe(true);
    expect(mockRepo.count).toHaveBeenCalledWith({ where: { jti: 'jti-1' } });
  });

  it('returns false when jti is not revoked', async () => {
    mockRepo.count.mockResolvedValue(0);
    await expect(repository.isRevoked('jti-2')).resolves.toBe(false);
  });
});
