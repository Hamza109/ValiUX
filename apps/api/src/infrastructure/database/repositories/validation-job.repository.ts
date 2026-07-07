import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ValidationJob } from "../entities/validation-job.entity";

export interface PaginationOptions {
  page?: number;
  limit?: number;
}

export interface ValidationJobStatusUpdate {
  status?: string;
  currentStage?: string | null;
  errorCode?: string | null;
  errorMessage?: string | null;
  startedAt?: Date | null;
  completedAt?: Date | null;
}

@Injectable()
export class ValidationJobRepository {
  constructor(
    @InjectRepository(ValidationJob)
    private readonly repo: Repository<ValidationJob>,
  ) {}

  async findById(id: string): Promise<ValidationJob | null> {
    return this.repo.findOne({ where: { id } });
  }

  async findByIdWithReport(id: string): Promise<ValidationJob | null> {
    return this.repo.findOne({
      where: { id },
      relations: ["report"],
    });
  }

  async findByUserId(
    userId: string,
    pagination: PaginationOptions = {},
  ): Promise<{ items: ValidationJob[]; total: number }> {
    const page = Math.max(1, pagination.page ?? 1);
    const limit = Math.min(100, Math.max(1, pagination.limit ?? 20));
    const skip = (page - 1) * limit;

    const [items, total] = await this.repo.findAndCount({
      where: { userId },
      relations: ["report"],
      order: { createdAt: "DESC" },
      skip,
      take: limit,
    });

    return { items, total };
  }

  async create(data: Partial<ValidationJob>): Promise<ValidationJob> {
    const job = this.repo.create(data);
    return this.repo.save(job);
  }

  async updateStatus(
    id: string,
    update: ValidationJobStatusUpdate,
  ): Promise<ValidationJob | null> {
    await this.repo.update(id, {
      ...(update.status !== undefined ? { status: update.status } : {}),
      ...(update.currentStage !== undefined
        ? { currentStage: update.currentStage }
        : {}),
      ...(update.errorCode !== undefined
        ? { errorCode: update.errorCode }
        : {}),
      ...(update.errorMessage !== undefined
        ? { errorMessage: update.errorMessage }
        : {}),
      ...(update.startedAt !== undefined
        ? { startedAt: update.startedAt }
        : {}),
      ...(update.completedAt !== undefined
        ? { completedAt: update.completedAt }
        : {}),
    });

    return this.findById(id);
  }
}
