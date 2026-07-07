import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Report } from './report.entity';

@Entity('report_scores')
export class ReportScore {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'report_id' })
  reportId!: string;

  @ManyToOne(() => Report, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'report_id' })
  report!: Report;

  @Column({ name: 'score_type', length: 32 })
  scoreType!: string;

  @Column({ name: 'score_value', type: 'smallint' })
  scoreValue!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
