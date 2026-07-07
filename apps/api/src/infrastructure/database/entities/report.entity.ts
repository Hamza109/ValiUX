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
import { ValidationJob } from './validation-job.entity';

@Entity('reports')
export class Report {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'validation_job_id', unique: true })
  validationJobId!: string;

  @OneToOne(() => ValidationJob, (job) => job.report)
  @JoinColumn({ name: 'validation_job_id' })
  validationJob!: ValidationJob;

  @Column({ name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'executive_summary', type: 'text' })
  executiveSummary!: string;

  @Column({ name: 'validation_summary', type: 'jsonb', default: {} })
  validationSummary!: Record<string, unknown>;

  @Column({ type: 'jsonb', default: [] })
  strengths!: unknown[];

  @Column({ name: 'improvement_areas', type: 'jsonb', default: [] })
  improvementAreas!: unknown[];

  @Column({ type: 'jsonb', default: [] })
  recommendations!: unknown[];

  @Column({ name: 'component_analysis', type: 'jsonb', default: [] })
  componentAnalysis!: unknown[];

  @Column({ name: 'report_version', default: 1 })
  reportVersion!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
