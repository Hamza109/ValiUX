import { Injectable, UnauthorizedException, Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { LoginDto } from './dto/login.dto';
import { AUTH_ADAPTER, AuthAdapter } from './adapters/auth-adapter.interface';
import { TokenRevocationRepository } from '../../infrastructure/database/repositories/token-revocation.repository';
import type { LoginResponseData, MeResponseData } from '@ux-validator/shared-types';
import type { JwtPayload } from './types/jwt-payload';

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH_ADAPTER) private readonly authAdapter: AuthAdapter,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly tokenRevocationRepository: TokenRevocationRepository,
  ) {}

  async login(dto: LoginDto): Promise<LoginResponseData> {
    const result = await this.authAdapter.authenticate({
      email: dto.email.toLowerCase().trim(),
      password: dto.password,
    });

    if (!result) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    const expiresIn = Number(this.configService.get('JWT_EXPIRES_IN', 86400));
    const jti = randomUUID();
    const payload = {
      sub: result.user.id,
      email: result.user.email,
      displayName: result.user.displayName,
      roles: result.roles,
      jti,
    };
    const accessToken = await this.jwtService.signAsync(payload, { expiresIn });

    return {
      accessToken,
      expiresIn,
      user: {
        id: result.user.id,
        email: result.user.email,
        displayName: result.user.displayName,
        roles: result.roles,
      },
    };
  }

  async logout(payload: JwtPayload): Promise<void> {
    const expiresAt = new Date(payload.exp * 1000);
    await this.tokenRevocationRepository.revoke(payload.jti, payload.sub, expiresAt);
  }

  getMe(payload: JwtPayload): MeResponseData {
    return {
      id: payload.sub,
      email: payload.email,
      displayName: payload.displayName,
      roles: payload.roles,
    };
  }
}
