import { Injectable } from '@nestjs/common';
import { TokenVaultService } from '../../../api/src/common/services/token-vault.service';

export interface TokenResolver {
  resolveToken(userId: string): Promise<string | null>;
}

@Injectable()
export class WorkerTokenResolver implements TokenResolver {
  constructor(private readonly tokenVault: TokenVaultService) {}

  resolveToken(userId: string): Promise<string | null> {
    return this.tokenVault.resolveToken(userId);
  }
}
