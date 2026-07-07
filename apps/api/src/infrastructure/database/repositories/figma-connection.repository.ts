import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  FigmaConnectionEntity,
  type FigmaConnectionStatus,
} from '../entities/figma-connection.entity';

@Injectable()
export class FigmaConnectionRepository {
  constructor(
    @InjectRepository(FigmaConnectionEntity)
    private readonly repo: Repository<FigmaConnectionEntity>,
  ) {}

  async findByUserId(userId: string): Promise<FigmaConnectionEntity | null> {
    return this.repo.findOne({ where: { userId } });
  }

  async upsert(
    userId: string,
    encryptedToken: string,
    status: FigmaConnectionStatus,
    lastVerifiedAt: Date,
  ): Promise<FigmaConnectionEntity> {
    const existing = await this.findByUserId(userId);
    if (existing) {
      existing.tokenVaultRef = encryptedToken;
      existing.connectionStatus = status;
      existing.lastVerifiedAt = lastVerifiedAt;
      return this.repo.save(existing);
    }

    return this.repo.save({
      userId,
      tokenVaultRef: encryptedToken,
      connectionStatus: status,
      lastVerifiedAt,
    });
  }

  async deleteByUserId(userId: string): Promise<void> {
    await this.repo.delete({ userId });
  }
}
