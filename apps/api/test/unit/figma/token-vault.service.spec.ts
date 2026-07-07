import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { TokenVaultService } from '../../../src/common/services/token-vault.service';
import { FigmaConnectionRepository } from '../../../src/infrastructure/database/repositories/figma-connection.repository';

describe('TokenVaultService', () => {
  const key = randomBytes(32).toString('base64');
  let service: TokenVaultService;
  const mockRepo = {
    findByUserId: jest.fn(),
  };

  beforeEach(async () => {
    mockRepo.findByUserId.mockReset();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TokenVaultService,
        {
          provide: ConfigService,
          useValue: { get: (name: string) => (name === 'FIGMA_TOKEN_ENCRYPTION_KEY' ? key : undefined) },
        },
        { provide: FigmaConnectionRepository, useValue: mockRepo },
      ],
    }).compile();

    service = module.get(TokenVaultService);
    service.onModuleInit();
  });

  it('encrypt/decrypt round-trip preserves plaintext', () => {
    const plaintext = 'figd_secret_token_value';
    const encrypted = service.encrypt(plaintext);
    expect(encrypted).not.toContain(plaintext);
    expect(service.decrypt(encrypted)).toBe(plaintext);
  });

  it('fails decrypt with wrong key', async () => {
    const encrypted = service.encrypt('figd_token');
    const wrongKeyModule = await Test.createTestingModule({
      providers: [
        TokenVaultService,
        {
          provide: ConfigService,
          useValue: {
            get: () => randomBytes(32).toString('base64'),
          },
        },
        { provide: FigmaConnectionRepository, useValue: mockRepo },
      ],
    }).compile();
    const wrongService = wrongKeyModule.get(TokenVaultService);
    wrongService.onModuleInit();
    expect(() => wrongService.decrypt(encrypted)).toThrow();
  });

  it('resolveToken returns decrypted token for active connection', async () => {
    const pat = 'figd_active_pat';
    const encrypted = service.encrypt(pat);
    mockRepo.findByUserId.mockResolvedValue({
      userId: 'user-1',
      connectionStatus: 'active',
      tokenVaultRef: encrypted,
    });

    await expect(service.resolveToken('user-1')).resolves.toBe(pat);
  });

  it('resolveToken returns null when no active connection', async () => {
    mockRepo.findByUserId.mockResolvedValue(null);
    await expect(service.resolveToken('user-1')).resolves.toBeNull();
  });
});
