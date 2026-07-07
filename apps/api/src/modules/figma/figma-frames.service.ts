import {
  BadRequestException,
  BadGatewayException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  FigmaApiError,
  FigmaAuthError,
  FigmaFileNotFoundError,
  FigmaRateLimitError,
  formatFigmaRateLimitMessage,
  FIGMA_CONNECTOR,
  type FigmaConnector,
} from '@ux-validator/figma-connector';
import type {
  FigmaFramePreviewResponse,
  FigmaFrameSummary,
  ListFigmaFramesResponse,
} from '@ux-validator/shared-types';
import { API_ERROR_CODES } from '@ux-validator/shared-types';
import { TokenVaultService } from '../../common/services/token-vault.service';
import { FigmaConnectionService } from './figma-connection.service';

@Injectable()
export class FigmaFramesService {
  constructor(
    private readonly figmaConnectionService: FigmaConnectionService,
    private readonly tokenVaultService: TokenVaultService,
    @Inject(FIGMA_CONNECTOR) private readonly figmaConnector: FigmaConnector,
  ) {}

  async listFramesForUser(userId: string, fileId: string): Promise<ListFigmaFramesResponse> {
    const status = await this.figmaConnectionService.getStatus(userId);
    if (status.connected !== true) {
      throw new BadRequestException({
        code: API_ERROR_CODES.FIGMA_NOT_CONNECTED,
        message: 'Connect your Figma account in Settings before loading frames.',
      });
    }

    const token = await this.tokenVaultService.resolveToken(userId);
    if (!token) {
      throw new BadRequestException({
        code: API_ERROR_CODES.FIGMA_NOT_CONNECTED,
        message: 'Connect your Figma account in Settings before loading frames.',
      });
    }

    let frames: FigmaFrameSummary[];
    try {
      frames = await this.figmaConnector.listTopLevelFrames(token, fileId);
    } catch (error) {
      this.mapFigmaConnectorError(error);
    }

    if (frames.length === 0) {
      throw new NotFoundException({
        code: API_ERROR_CODES.FIGMA_NO_FRAMES,
        message:
          'No top-level frames were found in this file. Add frames to your pages or paste a frame URL with node-id.',
      });
    }

    const nodeIds = frames.map((frame) => frame.id);
    let previewUrls: Map<string, string | null>;
    try {
      previewUrls = await this.figmaConnector.getFramePreviewUrls(token, fileId, nodeIds);
    } catch {
      previewUrls = new Map(nodeIds.map((id) => [id, null]));
    }

    const framesWithPreviews = frames.map((frame) => {
      const previewUrl = previewUrls.get(frame.id);
      return previewUrl ? { ...frame, previewUrl } : frame;
    });

    return { frames: framesWithPreviews };
  }

  async getFramePreviewForUser(
    userId: string,
    fileId: string,
    nodeId: string,
  ): Promise<FigmaFramePreviewResponse> {
    const status = await this.figmaConnectionService.getStatus(userId);
    if (status.connected !== true) {
      throw new BadRequestException({
        code: API_ERROR_CODES.FIGMA_NOT_CONNECTED,
        message: 'Connect your Figma account in Settings before loading frame previews.',
      });
    }

    const token = await this.tokenVaultService.resolveToken(userId);
    if (!token) {
      throw new BadRequestException({
        code: API_ERROR_CODES.FIGMA_NOT_CONNECTED,
        message: 'Connect your Figma account in Settings before loading frame previews.',
      });
    }

    const normalizedNodeId = normalizeFigmaNodeId(nodeId);

    try {
      const previewUrls = await this.figmaConnector.getFramePreviewUrls(token, fileId, [
        normalizedNodeId,
      ]);
      return { previewUrl: previewUrls.get(normalizedNodeId) ?? null };
    } catch (error) {
      if (
        error instanceof FigmaRateLimitError ||
        error instanceof FigmaAuthError ||
        error instanceof FigmaFileNotFoundError ||
        error instanceof FigmaApiError
      ) {
        this.mapFigmaConnectorError(error);
      }
      return { previewUrl: null };
    }
  }

  private mapFigmaConnectorError(error: unknown): never {
    if (error instanceof FigmaAuthError) {
      throw new UnauthorizedException({
        code: API_ERROR_CODES.FIGMA_AUTH_FAILED,
        message: 'Your Figma token could not access this file. Reconnect in Settings and try again.',
      });
    }

    if (error instanceof FigmaFileNotFoundError) {
      throw new NotFoundException({
        code: API_ERROR_CODES.FIGMA_FILE_NOT_FOUND,
        message: 'This Figma file was not found or you do not have access to it.',
      });
    }

    if (error instanceof FigmaApiError) {
      throw new BadGatewayException({
        code: API_ERROR_CODES.FIGMA_API_ERROR,
        message: 'Figma is temporarily unavailable. Please try again in a few minutes.',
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

    throw error;
  }
}

function normalizeFigmaNodeId(nodeId: string): string {
  const trimmed = nodeId.trim();
  return trimmed.includes(':') ? trimmed : trimmed.replace(/-/g, ':');
}
