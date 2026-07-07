import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Report } from './report.entity';

@Entity('findings')
export class Finding {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'report_id' })
  reportId!: string;

  @ManyToOne(() => Report, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'report_id' })
  report!: Report;

  @Column({ length: 32 })
  source!: string;

  @Column({ length: 64 })
  category!: string;

  @Column({ length: 32 })
  severity!: string;

  @Column({ length: 255 })
  title!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'text' })
  reason!: string;

  @Column({ type: 'text' })
  recommendation!: string;

  @Column({ type: 'text' })
  impact!: string;

  @Column({ name: 'affected_component_ref', type: 'varchar', length: 255, nullable: true })
  affectedComponentRef!: string | null;

  @Column({ name: 'rule_id', type: 'varchar', length: 128, nullable: true })
  ruleId!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
