import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import type {
  CreateValidationResponse,
  ValidationJobDetail,
  ValidationJobListQuery,
  ValidationJobListResponse,
  ValidationJobStatus,
} from '@ux-validator/shared-types';
import { API_ERROR_CODES } from '@ux-validator/shared-types';
import { FigmaUrlParseError, parseFigmaUrl } from '@ux-validator/figma-connector';
import { ResourceOwnershipService } from '../../common/services/resource-ownership.service';
import { TokenVaultService } from '../../common/services/token-vault.service';
import { ValidationJobRepository } from '../../infrastructure/database/repositories/validation-job.repository';
import { FigmaConnectionService } from '../figma/figma-connection.service';
import { CreateValidationDto } from './dto/create-validation.dto';
import { ValidationQueueService } from './validation-queue.service';
import { stageToPercentComplete } from './utils/stage-progress.util';
import type { PipelineStageName } from './pipeline-stage.constants';

@Injectable()
export class ValidationService {
  constructor(
    private readonly ownershipService: ResourceOwnershipService,
    private readonly validationJobRepository: ValidationJobRepository,
    private readonly figmaConnectionService: FigmaConnectionService,
    private readonly tokenVaultService: TokenVaultService,
    private readonly validationQueueService: ValidationQueueService,
  ) {}

  async createForUser(
    userId: string,
    dto: CreateValidationDto,
  ): Promise<CreateValidationResponse> {
    const status = await this.figmaConnectionService.getStatus(userId);
    if (status.connected !== true) {
      throw new BadRequestException({
        code: API_ERROR_CODES.FIGMA_NOT_CONNECTED,
        message: 'Connect your Figma account in Settings before submitting a validation.',
      });
    }

    let parsed;
    try {
      parsed = parseFigmaUrl(dto.figmaUrl);
    } catch (error) {
      if (error instanceof FigmaUrlParseError) {
        throw new BadRequestException({
          code: API_ERROR_CODES.INVALID_FIGMA_URL,
          message:
            'Enter a valid Figma design or frame URL (https://www.figma.com/design/… with node-id).',
        });
      }
      throw error;
    }

    if (parsed.nodeId === null) {
      throw new BadRequestException({
        code: API_ERROR_CODES.FIGMA_FRAME_REQUIRED,
        message:
          'Paste a frame URL that includes node-id, or use frame selection when available.',
      });
    }

    const token = await this.tokenVaultService.resolveToken(userId);
    if (!token) {
      throw new BadRequestException({
        code: API_ERROR_CODES.FIGMA_NOT_CONNECTED,
        message: 'Connect your Figma account in Settings before submitting a validation.',
      });
    }

    const job = await this.validationJobRepository.create({
      userId,
      figmaFileId: parsed.fileId,
      figmaNodeId: parsed.nodeId,
      figmaUrl: parsed.rawUrl,
      status: 'queued',
    });

    await this.validationQueueService.enqueue(job.id);

    return {
      jobId: job.id,
      status: 'queued',
      figmaFileId: parsed.fileId,
      figmaNodeId: parsed.nodeId,
      pollUrl: `/v1/validations/${job.id}`,
    };
  }

  async getJobForUser(userId: string, jobId: string): Promise<ValidationJobDetail> {
    await this.ownershipService.assertJobOwner(userId, jobId);

    const job = await this.validationJobRepository.findByIdWithReport(jobId);
    if (!job) {
      return { jobId, status: 'queued' };
    }

    return this.mapJobToDetail(job);
  }

  async listForUser(
    userId: string,
    query: ValidationJobListQuery = {},
  ): Promise<ValidationJobListResponse> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const { items, total } = await this.validationJobRepository.findByUserId(userId, {
      page,
      limit,
    });

    return {
      items: items.map((job) => ({
        id: job.id,
        status: job.status,
        figmaFileId: job.figmaFileId,
        figmaUrl: job.figmaUrl,
        createdAt: job.createdAt.toISOString(),
        ...(job.status === 'completed' && job.report?.id
          ? { reportId: job.report.id }
          : {}),
      })),
      total,
      page,
      limit,
    };
  }

  private mapJobToDetail(job: {
    id: string;
    status: string;
    currentStage: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    startedAt: Date | null;
    completedAt: Date | null;
    report?: { id: string };
  }): ValidationJobDetail {
    const status = job.status as ValidationJobStatus;
    const detail: ValidationJobDetail = {
      jobId: job.id,
      status,
    };

    if (status === 'running') {
      detail.startedAt = job.startedAt?.toISOString();
      detail.progress = {
        stage: job.currentStage ?? 'url_validation',
        percentComplete: stageToPercentComplete(job.currentStage as PipelineStageName | null),
      };
    }

    if (status === 'completed') {
      detail.startedAt = job.startedAt?.toISOString();
      detail.completedAt = job.completedAt?.toISOString();
      if (job.report?.id) {
        detail.reportId = job.report.id;
      }
    }

    if (status === 'failed') {
      detail.startedAt = job.startedAt?.toISOString();
      detail.completedAt = job.completedAt?.toISOString();
      detail.error = {
        code: job.errorCode ?? 'PIPELINE_FAILED',
        message: job.errorMessage ?? 'Validation failed. Please try again.',
      };
    }

    return detail;
  }
}
