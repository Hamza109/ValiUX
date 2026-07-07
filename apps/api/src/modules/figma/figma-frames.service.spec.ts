import { Test, TestingModule } from '@nestjs/testing';
import {
  BadGatewayException,
  BadRequestException,
  HttpException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { API_ERROR_CODES } from '@ux-validator/shared-types';
import {
  FigmaApiError,
  FigmaAuthError,
  FigmaFileNotFoundError,
  FigmaRateLimitError,
  FIGMA_CONNECTOR,
  type FigmaConnector,
} from '@ux-validator/figma-connector';
import { TokenVaultService } from '../../common/services/token-vault.service';
import { FigmaConnectionService } from './figma-connection.service';
import { FigmaFramesService } from './figma-frames.service';

describe('FigmaFramesService', () => {
  let service: FigmaFramesService;
  const mockConnectionService = {
    getStatus: jest.fn(),
  };
  const mockTokenVault = {
    resolveToken: jest.fn(),
  };
  const mockConnector: jest.Mocked<
    Pick<FigmaConnector, 'listTopLevelFrames' | 'getFramePreviewUrls'>
  > = {
    listTopLevelFrames: jest.fn(),
    getFramePreviewUrls: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FigmaFramesService,
        { provide: FigmaConnectionService, useValue: mockConnectionService },
        { provide: TokenVaultService, useValue: mockTokenVault },
        { provide: FIGMA_CONNECTOR, useValue: mockConnector },
      ],
    }).compile();

    service = module.get(FigmaFramesService);
  });

  it('throws FIGMA_NOT_CONNECTED when user is disconnected', async () => {
    mockConnectionService.getStatus.mockResolvedValue({ connected: false });

    await expect(service.listFramesForUser('user-1', 'abc123')).rejects.toMatchObject({
      response: { code: API_ERROR_CODES.FIGMA_NOT_CONNECTED },
    });
  });

  it('throws FIGMA_NO_FRAMES when discovery returns empty list', async () => {
    mockConnectionService.getStatus.mockResolvedValue({ connected: true });
    mockTokenVault.resolveToken.mockResolvedValue('figd_valid_test');
    mockConnector.listTopLevelFrames.mockResolvedValue([]);

    await expect(service.listFramesForUser('user-1', 'abc123')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(service.listFramesForUser('user-1', 'abc123')).rejects.toMatchObject({
      response: { code: API_ERROR_CODES.FIGMA_NO_FRAMES },
    });
  });

  it('maps FigmaAuthError to FIGMA_AUTH_FAILED', async () => {
    mockConnectionService.getStatus.mockResolvedValue({ connected: true });
    mockTokenVault.resolveToken.mockResolvedValue('figd_valid_test');
    mockConnector.listTopLevelFrames.mockRejectedValue(new FigmaAuthError());

    await expect(service.listFramesForUser('user-1', 'abc123')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('maps FigmaFileNotFoundError to FIGMA_FILE_NOT_FOUND', async () => {
    mockConnectionService.getStatus.mockResolvedValue({ connected: true });
    mockTokenVault.resolveToken.mockResolvedValue('figd_valid_test');
    mockConnector.listTopLevelFrames.mockRejectedValue(new FigmaFileNotFoundError());

    await expect(service.listFramesForUser('user-1', 'abc123')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('maps FigmaApiError to FIGMA_API_ERROR', async () => {
    mockConnectionService.getStatus.mockResolvedValue({ connected: true });
    mockTokenVault.resolveToken.mockResolvedValue('figd_valid_test');
    mockConnector.listTopLevelFrames.mockRejectedValue(new FigmaApiError());

    await expect(service.listFramesForUser('user-1', 'abc123')).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('maps FigmaRateLimitError to FIGMA_RATE_LIMITED', async () => {
    mockConnectionService.getStatus.mockResolvedValue({ connected: true });
    mockTokenVault.resolveToken.mockResolvedValue('figd_valid_test');
    mockConnector.listTopLevelFrames.mockRejectedValue(new FigmaRateLimitError());

    await expect(service.listFramesForUser('user-1', 'abc123')).rejects.toBeInstanceOf(
      HttpException,
    );
    await expect(service.listFramesForUser('user-1', 'abc123')).rejects.toMatchObject({
      response: { code: API_ERROR_CODES.FIGMA_RATE_LIMITED },
    });
  });

  it('returns frames with merged preview URLs', async () => {
    mockConnectionService.getStatus.mockResolvedValue({ connected: true });
    mockTokenVault.resolveToken.mockResolvedValue('figd_valid_test');
    mockConnector.listTopLevelFrames.mockResolvedValue([
      { id: '1:2', name: 'Login', pageName: 'Mobile' },
    ]);
    mockConnector.getFramePreviewUrls.mockResolvedValue(
      new Map([['1:2', 'https://preview.example/1-2.png']]),
    );

    const result = await service.listFramesForUser('user-1', 'abc123');

    expect(result.frames).toEqual([
      {
        id: '1:2',
        name: 'Login',
        pageName: 'Mobile',
        previewUrl: 'https://preview.example/1-2.png',
      },
    ]);
  });

  it('omits previewUrl when preview fetch returns null', async () => {
    mockConnectionService.getStatus.mockResolvedValue({ connected: true });
    mockTokenVault.resolveToken.mockResolvedValue('figd_valid_test');
    mockConnector.listTopLevelFrames.mockResolvedValue([
      { id: '1:2', name: 'Login', pageName: 'Mobile' },
    ]);
    mockConnector.getFramePreviewUrls.mockResolvedValue(new Map([['1:2', null]]));

    const result = await service.listFramesForUser('user-1', 'abc123');

    expect(result.frames[0]).toEqual({ id: '1:2', name: 'Login', pageName: 'Mobile' });
  });

  it('returns preview URL for a single frame node', async () => {
    mockConnectionService.getStatus.mockResolvedValue({ connected: true });
    mockTokenVault.resolveToken.mockResolvedValue('figd_valid_test');
    mockConnector.getFramePreviewUrls.mockResolvedValue(
      new Map([['42:15', 'https://preview.example/42-15.png']]),
    );

    const result = await service.getFramePreviewForUser('user-1', 'abc123', '42-15');

    expect(mockConnector.getFramePreviewUrls).toHaveBeenCalledWith('figd_valid_test', 'abc123', [
      '42:15',
    ]);
    expect(result).toEqual({ previewUrl: 'https://preview.example/42-15.png' });
  });

  it('returns 429 FIGMA_RATE_LIMITED when preview hits rate limit', async () => {
    mockConnectionService.getStatus.mockResolvedValue({ connected: true });
    mockTokenVault.resolveToken.mockResolvedValue('figd_valid_test');
    mockConnector.getFramePreviewUrls.mockRejectedValue(new FigmaRateLimitError());

    await expect(service.getFramePreviewForUser('user-1', 'abc123', '1:2')).rejects.toMatchObject({
      response: { code: API_ERROR_CODES.FIGMA_RATE_LIMITED },
    });
  });

  it('propagates FIGMA_API_ERROR when preview fetch fails upstream', async () => {
    mockConnectionService.getStatus.mockResolvedValue({ connected: true });
    mockTokenVault.resolveToken.mockResolvedValue('figd_valid_test');
    mockConnector.getFramePreviewUrls.mockRejectedValue(new FigmaApiError('upstream'));

    await expect(service.getFramePreviewForUser('user-1', 'abc123', '1:2')).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });
});
