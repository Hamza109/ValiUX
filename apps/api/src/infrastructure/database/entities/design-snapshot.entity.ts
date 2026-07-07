import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { ValidationJob } from './validation-job.entity';

export type RetentionPolicy = 'ephemeral';

@Entity('design_snapshots')
export class DesignSnapshot {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'validation_job_id', unique: true })
  validationJobId!: string;

  @OneToOne(() => ValidationJob)
  @JoinColumn({ name: 'validation_job_id' })
  validationJob!: ValidationJob;

  @Column({ name: 'storage_ref', length: 512 })
  storageRef!: string;

  @Column({ name: 'retention_policy', length: 32, default: 'ephemeral' })
  retentionPolicy!: RetentionPolicy;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt!: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
