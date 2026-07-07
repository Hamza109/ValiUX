import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ValidationController } from './validation.controller';
import { ValidationService } from './validation.service';
import { ValidationQueueService } from './validation-queue.service';
import { ValidationJob } from '../../infrastructure/database/entities/validation-job.entity';
import { Report } from '../../infrastructure/database/entities/report.entity';
import { ReportScore } from '../../infrastructure/database/entities/report-score.entity';
import { Finding } from '../../infrastructure/database/entities/finding.entity';
import { ValidationJobRepository } from '../../infrastructure/database/repositories/validation-job.repository';
import { ReportRepository } from '../../infrastructure/database/repositories/report.repository';
import { ResourceOwnershipService } from '../../common/services/resource-ownership.service';
import { RolesGuard } from '../../common/guards/roles.guard';
import { FigmaModule } from '../figma/figma.module';
import { QueueModule } from '../queue/queue.module';

@Module({
  imports: [TypeOrmModule.forFeature([ValidationJob, Report, ReportScore, Finding]), FigmaModule, QueueModule],
  controllers: [ValidationController],
  providers: [
    ValidationService,
    ValidationQueueService,
    ValidationJobRepository,
    ReportRepository,
    ResourceOwnershipService,
    RolesGuard,
  ],
})
export class ValidationModule {}
