import { BadRequestException } from '@nestjs/common';
import { ValidationService } from '../../../src/modules/validation/validation.service';
import { ResourceOwnershipService } from '../../../src/common/services/resource-ownership.service';
import { FigmaConnectionService } from '../../../src/modules/figma/figma-connection.service';
import { TokenVaultService } from '../../../src/common/services/token-vault.service';
import type { ValidationJob } from '../../../src/infrastructure/database/entities/validation-job.entity';
import { API_ERROR_CODES } from '@ux-validator/shared-types';

describe('ValidationService', () => {
  const userId = '11111111-1111-4111-8111-111111111111';
  const frameUrl = 'https://www.figma.com/design/abc123/My-Design?node-id=1-2';
  const mockOwnership = { assertJobOwner: jest.fn() };
  const mockJobRepo = { findByUserId: jest.fn(), create: jest.fn() };
  const mockFigmaConnection = { getStatus: jest.fn() };
  const mockTokenVault = { resolveToken: jest.fn() };
  const mockQueue = { enqueue: jest.fn().mockResolvedValue(undefined) };
  let service: ValidationService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ValidationService(
      mockOwnership as unknown as ResourceOwnershipService,
      mockJobRepo as never,
      mockFigmaConnection as unknown as FigmaConnectionService,
      mockTokenVault as unknown as TokenVaultService,
      mockQueue as never,
    );
  });

  it('listForUser includes reportId for completed jobs', async () => {
    const job = {
      id: 'job-1',
      status: 'completed',
      figmaFileId: 'file-1',
      figmaUrl: 'https://figma.com/file/1',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      report: { id: 'report-1' },
    } as ValidationJob;
    mockJobRepo.findByUserId.mockResolvedValue({ items: [job], total: 1 });

    const result = await service.listForUser(userId, { page: 2, limit: 10 });

    expect(result.items[0]).toMatchObject({
      id: 'job-1',
      reportId: 'report-1',
    });
  });

  it('listForUser calls repository with correct userId', async () => {
    const job = {
      id: 'job-1',
      status: 'failed',
      figmaFileId: 'file-1',
      figmaUrl: 'https://figma.com/file/1',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    } as ValidationJob;
    mockJobRepo.findByUserId.mockResolvedValue({ items: [job], total: 1 });

    const result = await service.listForUser(userId, { page: 2, limit: 10 });

    expect(mockJobRepo.findByUserId).toHaveBeenCalledWith(userId, { page: 2, limit: 10 });
    expect(result).toEqual({
      items: [
        {
          id: 'job-1',
          status: 'failed',
          figmaFileId: 'file-1',
          figmaUrl: 'https://figma.com/file/1',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      total: 1,
      page: 2,
      limit: 10,
    });
  });

  it('createForUser throws FIGMA_NOT_CONNECTED when disconnected', async () => {
    mockFigmaConnection.getStatus.mockResolvedValue({
      connected: false,
      status: null,
      lastVerifiedAt: null,
    });

    await expect(
      service.createForUser(userId, { figmaUrl: frameUrl }),
    ).rejects.toMatchObject({
      response: {
        code: API_ERROR_CODES.FIGMA_NOT_CONNECTED,
      },
    });
  });

  it('createForUser throws INVALID_FIGMA_URL for malformed URL', async () => {
    mockFigmaConnection.getStatus.mockResolvedValue({
      connected: true,
      status: 'active',
      lastVerifiedAt: '2026-07-04T10:00:00.000Z',
    });

    await expect(
      service.createForUser(userId, { figmaUrl: 'https://example.com' }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      service.createForUser(userId, { figmaUrl: 'https://example.com' }),
    ).rejects.toMatchObject({
      response: { code: API_ERROR_CODES.INVALID_FIGMA_URL },
    });
  });

  it('createForUser throws FIGMA_FRAME_REQUIRED for file-only URL', async () => {
    mockFigmaConnection.getStatus.mockResolvedValue({
      connected: true,
      status: 'active',
      lastVerifiedAt: '2026-07-04T10:00:00.000Z',
    });

    await expect(
      service.createForUser(userId, {
        figmaUrl: 'https://www.figma.com/design/abc123/My-Design',
      }),
    ).rejects.toMatchObject({
      response: { code: API_ERROR_CODES.FIGMA_FRAME_REQUIRED },
    });
    expect(mockJobRepo.create).not.toHaveBeenCalled();
  });

  it('createForUser returns queued job without synchronous Figma file verify', async () => {
    mockFigmaConnection.getStatus.mockResolvedValue({
      connected: true,
      status: 'active',
      lastVerifiedAt: '2026-07-04T10:00:00.000Z',
    });
    mockTokenVault.resolveToken.mockResolvedValue('figd_valid_test');
    mockJobRepo.create.mockResolvedValue({
      id: 'job-new-1',
      userId,
      figmaFileId: 'abc123',
      figmaNodeId: '1:2',
      figmaUrl: frameUrl,
      status: 'queued',
      createdAt: new Date(),
    });

    const result = await service.createForUser(userId, { figmaUrl: frameUrl });

    expect(mockQueue.enqueue).toHaveBeenCalledWith('job-new-1');
    expect(result).toEqual({
      jobId: 'job-new-1',
      status: 'queued',
      figmaFileId: 'abc123',
      figmaNodeId: '1:2',
      pollUrl: '/v1/validations/job-new-1',
    });
  });
});
