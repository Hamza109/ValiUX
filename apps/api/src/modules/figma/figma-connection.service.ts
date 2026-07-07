import {
  BadGatewayException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  FigmaApiError,
  FigmaAuthError,
  FigmaRateLimitError,
  formatFigmaRateLimitMessage,
  FIGMA_CONNECTOR,
  type FigmaConnector,
} from '@ux-validator/figma-connector';
import type { FigmaConnectionResponse } from '@ux-validator/shared-types';
import { API_ERROR_CODES } from '@ux-validator/shared-types';
import { TokenVaultService } from '../../common/services/token-vault.service';
import { FigmaConnectionRepository } from '../../infrastructure/database/repositories/figma-connection.repository';

@Injectable()
export class FigmaConnectionService {
  constructor(
    private readonly repository: FigmaConnectionRepository,
    private readonly tokenVault: TokenVaultService,
    @Inject(FIGMA_CONNECTOR) private readonly figmaConnector: FigmaConnector,
  ) {}

  async connect(userId: string, personalAccessToken: string): Promise<FigmaConnectionResponse> {
    this.assertValidPat(personalAccessToken);

    try {
      await this.figmaConnector.verifyConnection(personalAccessToken);
    } catch (error) {
      if (error instanceof FigmaAuthError) {
        throw new UnauthorizedException({
          code: API_ERROR_CODES.FIGMA_AUTH_FAILED,
          message: 'Your Figma token could not be verified. Check the token and try again.',
        });
      }
      if (error instanceof FigmaApiError) {
        throw new BadGatewayException({
          code: API_ERROR_CODES.FIGMA_API_ERROR,
          message: 'Figma is temporarily unavailable. Please try again later.',
        });
      }
      if (error instanceof FigmaRateLimitError) {
        throw new HttpException(
          {
            code: API_ERROR_CODES.FIGMA_RATE_LIMITED,
            message: formatFigmaRateLimitMessage(error),
            details: [
              {
                retryAfterSeconds: error.retryAfterSeconds,
                planTier: error.planTier,
              },
            ],
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      throw new BadGatewayException({
        code: API_ERROR_CODES.FIGMA_API_ERROR,
        message: 'Figma is temporarily unavailable. Please try again later.',
      });
    }

    const encrypted = this.tokenVault.encrypt(personalAccessToken);
    const lastVerifiedAt = new Date();
    const saved = await this.repository.upsert(userId, encrypted, 'active', lastVerifiedAt);

    return this.toResponse(saved.connectionStatus, saved.lastVerifiedAt);
  }

  async getStatus(userId: string): Promise<FigmaConnectionResponse> {
    const connection = await this.repository.findByUserId(userId);
    if (!connection || connection.connectionStatus !== 'active') {
      return { connected: false, status: null, lastVerifiedAt: null };
    }
    return this.toResponse(connection.connectionStatus, connection.lastVerifiedAt);
  }

  async disconnect(userId: string): Promise<void> {
    await this.repository.deleteByUserId(userId);
  }

  private assertValidPat(personalAccessToken: string): void {
    const trimmed = personalAccessToken?.trim() ?? '';
    if (!trimmed || trimmed.length > 512) {
      throw new UnprocessableEntityException({
        code: API_ERROR_CODES.FIGMA_TOKEN_INVALID,
        message: 'Personal access token is invalid or malformed.',
      });
    }
  }

  private toResponse(
    status: 'active' | 'revoked' | 'expired',
    lastVerifiedAt: Date | null,
  ): FigmaConnectionResponse {
    return {
      connected: status === 'active',
      status,
      lastVerifiedAt: lastVerifiedAt ? lastVerifiedAt.toISOString() : null,
    };
  }
}
