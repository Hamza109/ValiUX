import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { FigmaModule } from './modules/figma/figma.module';
import { ValidationModule } from './modules/validation/validation.module';
import { ReportModule } from './modules/report/report.module';
import { QueueModule } from './modules/queue/queue.module';
import { User } from './infrastructure/database/entities/user.entity';
import { Role } from './infrastructure/database/entities/role.entity';
import { UserRole } from './infrastructure/database/entities/user-role.entity';
import { TokenRevocation } from './infrastructure/database/entities/token-revocation.entity';
import { ValidationJob } from './infrastructure/database/entities/validation-job.entity';
import { Report } from './infrastructure/database/entities/report.entity';
import { ReportScore } from './infrastructure/database/entities/report-score.entity';
import { Finding } from './infrastructure/database/entities/finding.entity';
import { DesignSnapshot } from './infrastructure/database/entities/design-snapshot.entity';
import { FigmaConnectionEntity } from './infrastructure/database/entities/figma-connection.entity';
import { RetentionModule } from './modules/retention/retention.module';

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
    AuthModule,
    HealthModule,
    FigmaModule,
    QueueModule,
    ValidationModule,
    ReportModule,
    RetentionModule,
  ],
})
export class AppModule {}
