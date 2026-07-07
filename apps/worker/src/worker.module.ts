import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../../api/src/infrastructure/database/entities/user.entity';
import { Role } from '../../api/src/infrastructure/database/entities/role.entity';
import { UserRole } from '../../api/src/infrastructure/database/entities/user-role.entity';
import { TokenRevocation } from '../../api/src/infrastructure/database/entities/token-revocation.entity';
import { ValidationJob } from '../../api/src/infrastructure/database/entities/validation-job.entity';
import { Report } from '../../api/src/infrastructure/database/entities/report.entity';
import { ReportScore } from '../../api/src/infrastructure/database/entities/report-score.entity';
import { Finding } from '../../api/src/infrastructure/database/entities/finding.entity';
import { DesignSnapshot } from '../../api/src/infrastructure/database/entities/design-snapshot.entity';
import { DesignSnapshotRepository } from '../../api/src/infrastructure/database/repositories/design-snapshot.repository';
import { DesignSnapshotService } from './pipeline/design-snapshot.service';
import { FigmaConnectionEntity } from '../../api/src/infrastructure/database/entities/figma-connection.entity';
import { FigmaConnectionRepository } from '../../api/src/infrastructure/database/repositories/figma-connection.repository';
import { ReportRepository } from '../../api/src/infrastructure/database/repositories/report.repository';
import { TokenVaultService } from '../../api/src/common/services/token-vault.service';
import { PipelineOrchestrator } from './pipeline/pipeline.orchestrator';
import { ValidationJobProcessor } from './validation-job.processor';
import { JobStatusUpdater } from './services/job-status-updater';
import { WorkerTokenResolver } from './services/token-resolver';
import { WorkerReportPersister } from './services/report-persister';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.get<string>('DATABASE_URL'),
        entities: [
          User,
          Role,
          UserRole,
          TokenRevocation,
          ValidationJob,
          Report,
          ReportScore,
          Finding,
          DesignSnapshot,
          FigmaConnectionEntity,
        ],
        synchronize: false,
        logging: config.get('NODE_ENV') === 'development',
      }),
    }),
    TypeOrmModule.forFeature([ValidationJob, Report, ReportScore, Finding, DesignSnapshot, FigmaConnectionEntity]),
  ],
  providers: [
    FigmaConnectionRepository,
    ReportRepository,
    DesignSnapshotRepository,
    DesignSnapshotService,
    TokenVaultService,
    WorkerTokenResolver,
    WorkerReportPersister,
    JobStatusUpdater,
    PipelineOrchestrator,
    ValidationJobProcessor,
  ],
})
export class WorkerModule {}
