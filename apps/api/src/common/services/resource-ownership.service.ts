import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { API_ERROR_CODES } from '@ux-validator/shared-types';
import { ValidationJobRepository } from '../../infrastructure/database/repositories/validation-job.repository';
import { ReportRepository } from '../../infrastructure/database/repositories/report.repository';

@Injectable()
export class ResourceOwnershipService {
  constructor(
    private readonly validationJobRepository: ValidationJobRepository,
    private readonly reportRepository: ReportRepository,
  ) {}

  async assertJobOwner(userId: string, jobId: string): Promise<void> {
    const job = await this.validationJobRepository.findById(jobId);
    if (!job) {
      throw new NotFoundException({
        code: API_ERROR_CODES.NOT_FOUND,
        message: 'Validation job not found',
      });
    }
    if (job.userId !== userId) {
      throw new ForbiddenException({
        code: API_ERROR_CODES.FORBIDDEN,
        message: 'You do not have access to this resource',
      });
    }
  }

  async assertReportOwner(userId: string, reportId: string): Promise<void> {
    const report = await this.reportRepository.findById(reportId);
    if (!report) {
      throw new NotFoundException({
        code: API_ERROR_CODES.NOT_FOUND,
        message: 'Report not found',
      });
    }
    if (report.userId !== userId) {
      throw new ForbiddenException({
        code: API_ERROR_CODES.FORBIDDEN,
        message: 'You do not have access to this resource',
      });
    }
  }
}
