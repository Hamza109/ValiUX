import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToOne,
} from 'typeorm';
import { User } from './user.entity';
import { Report } from './report.entity';

@Entity('validation_jobs')
export class ValidationJob {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'figma_file_id', length: 64 })
  figmaFileId!: string;

  @Column({ name: 'figma_node_id', type: 'varchar', length: 64, nullable: true })
  figmaNodeId!: string | null;

  @Column({ name: 'figma_url', type: 'text' })
  figmaUrl!: string;

  @Column({ length: 32 })
  status!: string;

  @Column({ name: 'current_stage', type: 'varchar', length: 64, nullable: true })
  currentStage!: string | null;

  @Column({ name: 'error_code', type: 'varchar', length: 64, nullable: true })
  errorCode!: string | null;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage!: string | null;

  @Column({ name: 'started_at', type: 'timestamptz', nullable: true })
  startedAt!: Date | null;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @OneToOne(() => Report, (report) => report.validationJob)
  report?: Report;
}
