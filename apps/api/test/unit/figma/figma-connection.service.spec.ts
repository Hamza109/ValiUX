import {
  BadGatewayException,
  HttpException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { FigmaAuthError, FigmaApiError, FigmaRateLimitError } from '@ux-validator/figma-connector';
import { API_ERROR_CODES } from '@ux-validator/shared-types';
import { FigmaConnectionService } from '../../../src/modules/figma/figma-connection.service';

describe('FigmaConnectionService', () => {
  const mockRepo = {
    findByUserId: jest.fn(),
    upsert: jest.fn(),
    deleteByUserId: jest.fn(),
  };
  const mockVault = {
    encrypt: jest.fn((value: string) => `enc:${value}`),
    decrypt: jest.fn(),
  };
  const mockConnector = {
    verifyConnection: jest.fn(),
  };

  let service: FigmaConnectionService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new FigmaConnectionService(
      mockRepo as never,
      mockVault as never,
      mockConnector as never,
    );
  });

  it('connect verifies, encrypts, persists, and returns metadata', async () => {
    mockConnector.verifyConnection.mockResolvedValue({ figmaUserId: 'fig-1' });
    mockRepo.upsert.mockResolvedValue({
      connectionStatus: 'active',
      lastVerifiedAt: new Date('2026-07-04T10:00:00.000Z'),
    });

    const result = await service.connect('user-1', 'figd_valid_pat');

    expect(mockConnector.verifyConnection).toHaveBeenCalledWith('figd_valid_pat');
    expect(mockVault.encrypt).toHaveBeenCalledWith('figd_valid_pat');
    expect(mockRepo.upsert).toHaveBeenCalledWith(
      'user-1',
      'enc:figd_valid_pat',
      'active',
      expect.any(Date),
    );
    expect(result.connected).toBe(true);
    expect(result.status).toBe('active');
    expect(result).not.toHaveProperty('personalAccessToken');
  });

  it('connect throws FIGMA_AUTH_FAILED without repository write', async () => {
    mockConnector.verifyConnection.mockRejectedValue(new FigmaAuthError());

    await expect(service.connect('user-1', 'figd_bad')).rejects.toMatchObject({
      response: { code: API_ERROR_CODES.FIGMA_AUTH_FAILED },
    });
    expect(mockRepo.upsert).not.toHaveBeenCalled();
  });

  it('connect throws FIGMA_API_ERROR on upstream failure', async () => {
    mockConnector.verifyConnection.mockRejectedValue(new FigmaApiError());

    await expect(service.connect('user-1', 'figd_valid')).rejects.toBeInstanceOf(
      BadGatewayException,
    );
    expect(mockRepo.upsert).not.toHaveBeenCalled();
  });

  it('connect throws FIGMA_RATE_LIMITED on rate limit', async () => {
    mockConnector.verifyConnection.mockRejectedValue(new FigmaRateLimitError());

    await expect(service.connect('user-1', 'figd_valid')).rejects.toBeInstanceOf(HttpException);
    await expect(service.connect('user-1', 'figd_valid')).rejects.toMatchObject({
      response: { code: API_ERROR_CODES.FIGMA_RATE_LIMITED },
    });
    expect(mockRepo.upsert).not.toHaveBeenCalled();
  });

  it('connect throws FIGMA_TOKEN_INVALID for whitespace-only token', async () => {
    await expect(service.connect('user-1', '   ')).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
    expect(mockConnector.verifyConnection).not.toHaveBeenCalled();
  });

  it('getStatus never includes token in response', async () => {
    mockRepo.findByUserId.mockResolvedValue({
      connectionStatus: 'active',
      lastVerifiedAt: new Date('2026-07-04T10:00:00.000Z'),
      tokenVaultRef: 'enc:secret',
    });

    const result = await service.getStatus('user-1');
    expect(result.connected).toBe(true);
    expect(JSON.stringify(result)).not.toContain('secret');
  });

  it('getStatus returns disconnected when no row', async () => {
    mockRepo.findByUserId.mockResolvedValue(null);
    await expect(service.getStatus('user-1')).resolves.toEqual({
      connected: false,
      status: null,
      lastVerifiedAt: null,
    });
  });

  it('disconnect deletes by user id', async () => {
    await service.disconnect('user-1');
    expect(mockRepo.deleteByUserId).toHaveBeenCalledWith('user-1');
  });
});
