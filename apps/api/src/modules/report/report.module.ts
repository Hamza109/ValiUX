import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReportController } from './report.controller';
import { ReportService } from './report.service';
import { ValidationJob } from '../../infrastructure/database/entities/validation-job.entity';
import { Report } from '../../infrastructure/database/entities/report.entity';
import { ReportScore } from '../../infrastructure/database/entities/report-score.entity';
import { Finding } from '../../infrastructure/database/entities/finding.entity';
import { ValidationJobRepository } from '../../infrastructure/database/repositories/validation-job.repository';
import { ReportRepository } from '../../infrastructure/database/repositories/report.repository';
import { ResourceOwnershipService } from '../../common/services/resource-ownership.service';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ReportPdfService } from './report-pdf.service';

@Module({
  imports: [TypeOrmModule.forFeature([ValidationJob, Report, ReportScore, Finding])],
  controllers: [ReportController],
  providers: [
    ReportService,
    ValidationJobRepository,
    ReportRepository,
    ReportPdfService,
    ResourceOwnershipService,
    RolesGuard,
  ],
})
export class ReportModule {}
