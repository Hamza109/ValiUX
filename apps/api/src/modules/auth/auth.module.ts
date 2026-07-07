import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LocalCredentialsAuthAdapter } from './adapters/local-credentials.adapter';
import { AUTH_ADAPTER } from './adapters/auth-adapter.interface';
import { User } from '../../infrastructure/database/entities/user.entity';
import { TokenRevocation } from '../../infrastructure/database/entities/token-revocation.entity';
import { UserRepository } from '../../infrastructure/database/repositories/user.repository';
import { TokenRevocationRepository } from '../../infrastructure/database/repositories/token-revocation.repository';
import { AuthGuard } from '../../common/guards/auth.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, TokenRevocation]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET', 'dev-secret-change-me'),
        signOptions: {
          expiresIn: Number(config.get('JWT_EXPIRES_IN', 86400)),
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    UserRepository,
    TokenRevocationRepository,
    AuthGuard,
    {
      provide: AUTH_ADAPTER,
      useClass: LocalCredentialsAuthAdapter,
    },
  ],
  exports: [AuthService, JwtModule, AuthGuard, TokenRevocationRepository],
})
export class AuthModule {}
