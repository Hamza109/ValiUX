import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TokenRevocation } from '../entities/token-revocation.entity';

@Injectable()
export class TokenRevocationRepository {
  constructor(
    @InjectRepository(TokenRevocation)
    private readonly repo: Repository<TokenRevocation>,
  ) {}

  async revoke(jti: string, userId: string, expiresAt: Date): Promise<void> {
    await this.repo.save({
      jti,
      userId,
      expiresAt,
      revokedAt: new Date(),
    });
  }

  async isRevoked(jti: string): Promise<boolean> {
    const count = await this.repo.count({ where: { jti } });
    return count > 0;
  }
}
