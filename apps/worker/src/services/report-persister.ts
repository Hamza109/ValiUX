import { Injectable } from '@nestjs/common';
import type { ReportPayload } from '@ux-validator/report-builder';
import { ReportRepository } from '../../../api/src/infrastructure/database/repositories/report.repository';
import { Report } from '../../../api/src/infrastructure/database/entities/report.entity';

export interface ReportPersister {
  createFromPayload(jobId: string, userId: string, payload: ReportPayload): Promise<Report>;
}

@Injectable()
export class WorkerReportPersister implements ReportPersister {
  constructor(private readonly reportRepository: ReportRepository) {}

  createFromPayload(
    jobId: string,
    userId: string,
    payload: ReportPayload,
  ): Promise<Report> {
    return this.reportRepository.createFromPayload(jobId, userId, payload);
  }
}
