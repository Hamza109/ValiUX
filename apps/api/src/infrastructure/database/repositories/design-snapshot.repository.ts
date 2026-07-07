import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, Repository } from 'typeorm';
import { DesignSnapshot } from '../entities/design-snapshot.entity';
import type { RetentionPolicy } from '../entities/design-snapshot.entity';

export interface CreateDesignSnapshotInput {
  validationJobId: string;
  storageRef: string;
  retentionPolicy: RetentionPolicy;
  expiresAt: Date;
}

@Injectable()
export class DesignSnapshotRepository {
  constructor(
    @InjectRepository(DesignSnapshot)
    private readonly repo: Repository<DesignSnapshot>,
  ) {}

  async create(input: CreateDesignSnapshotInput): Promise<DesignSnapshot> {
    if (input.retentionPolicy !== 'ephemeral') {
      throw new Error('Only ephemeral retention policy is supported in MVP.');
    }

    const row = this.repo.create({
      validationJobId: input.validationJobId,
      storageRef: input.storageRef,
      retentionPolicy: input.retentionPolicy,
      expiresAt: input.expiresAt,
    });
    return this.repo.save(row);
  }

  async findByJobId(validationJobId: string): Promise<DesignSnapshot | null> {
    return this.repo.findOne({ where: { validationJobId } });
  }

  async findExpiredBatch(limit: number): Promise<DesignSnapshot[]> {
    return this.repo.find({
      where: {
        expiresAt: LessThanOrEqual(new Date()),
      },
      order: { expiresAt: 'ASC' },
      take: limit,
    });
  }

  async deleteById(id: string): Promise<void> {
    await this.repo.delete({ id });
  }
}
