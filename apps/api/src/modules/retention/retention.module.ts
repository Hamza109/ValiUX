import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DesignSnapshot } from '../../infrastructure/database/entities/design-snapshot.entity';
import { DesignSnapshotRepository } from '../../infrastructure/database/repositories/design-snapshot.repository';
import { SnapshotCleanupService } from './snapshot-cleanup.service';

@Module({
  imports: [TypeOrmModule.forFeature([DesignSnapshot])],
  providers: [DesignSnapshotRepository, SnapshotCleanupService],
  exports: [DesignSnapshotRepository, SnapshotCleanupService],
})
export class RetentionModule {}
