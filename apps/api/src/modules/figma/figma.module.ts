import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  FIGMA_CONNECTOR,
  FigmaConnectorImpl,
  MockFigmaConnector,
} from '@ux-validator/figma-connector';
import { FigmaConnectionEntity } from '../../infrastructure/database/entities/figma-connection.entity';
import { FigmaConnectionRepository } from '../../infrastructure/database/repositories/figma-connection.repository';
import { TokenVaultService } from '../../common/services/token-vault.service';
import { RolesGuard } from '../../common/guards/roles.guard';
import { FigmaController } from './figma.controller';
import { FigmaConnectionService } from './figma-connection.service';
import { FigmaFramesController } from './figma-frames.controller';
import { FigmaFramesService } from './figma-frames.service';

@Module({
  imports: [TypeOrmModule.forFeature([FigmaConnectionEntity])],
  controllers: [FigmaController, FigmaFramesController],
  providers: [
    FigmaConnectionService,
    FigmaFramesService,
    FigmaConnectionRepository,
    TokenVaultService,
    RolesGuard,
    {
      provide: FIGMA_CONNECTOR,
      useFactory: (config: ConfigService) => {
        if (config.get<string>('FIGMA_CONNECTOR_MOCK') === 'true') {
          return new MockFigmaConnector();
        }
        return new FigmaConnectorImpl({
          baseUrl: config.get<string>('FIGMA_API_BASE_URL', 'https://api.figma.com'),
        });
      },
      inject: [ConfigService],
    },
  ],
  exports: [FigmaConnectionService, FigmaFramesService, TokenVaultService, FIGMA_CONNECTOR],
})
export class FigmaModule {}
