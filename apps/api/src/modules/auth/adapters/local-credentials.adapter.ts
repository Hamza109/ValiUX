import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { UserRepository } from '../../../infrastructure/database/repositories/user.repository';
import { AuthAdapter, AuthCredentials, AuthResult } from './auth-adapter.interface';

@Injectable()
export class LocalCredentialsAuthAdapter implements AuthAdapter {
  constructor(private readonly userRepository: UserRepository) {}

  async authenticate(credentials: AuthCredentials): Promise<AuthResult | null> {
    const user = await this.userRepository.findByEmailWithRoles(credentials.email);
    if (!user?.passwordHash || user.status !== 'active') {
      return null;
    }

    const valid = await bcrypt.compare(credentials.password, user.passwordHash);
    if (!valid) return null;

    const roles = user.userRoles?.map((ur) => ur.role.name) ?? [];
    return { user, roles };
  }
}
