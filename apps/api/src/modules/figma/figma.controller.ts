import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Put,
  UnprocessableEntityException,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBearerAuth,
  ApiBody,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { API_ERROR_CODES } from '@ux-validator/shared-types';
import type { FigmaConnectionResponse } from '@ux-validator/shared-types';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ApiErrorBodyDto } from '../../common/swagger/auth-response.dto';
import type { JwtPayload } from '../auth/types/jwt-payload';
import { FigmaConnectionService } from './figma-connection.service';
import { PutFigmaConnectionDto } from './dto/put-figma-connection.dto';

class FigmaConnectionDataDto {
  connected!: boolean;
  status!: string | null;
  lastVerifiedAt!: string | null;
}

@ApiTags('Figma')
@ApiBearerAuth('access-token')
@Roles('user')
@UseGuards(RolesGuard)
@Controller('figma')
export class FigmaController {
  constructor(private readonly figmaConnectionService: FigmaConnectionService) {}

  @Get('connection')
  @ApiOperation({ summary: 'Get Figma connection status (metadata only)' })
  @ApiOkResponse({
    description: 'Connection metadata — token value is never returned',
    type: FigmaConnectionDataDto,
  })
  @ApiUnauthorizedResponse({ description: 'Authentication required', type: ApiErrorBodyDto })
  @ApiForbiddenResponse({ description: 'Insufficient permissions', type: ApiErrorBodyDto })
  getConnection(@CurrentUser() user: JwtPayload): Promise<FigmaConnectionResponse> {
    return this.figmaConnectionService.getStatus(user.sub);
  }

  @Put('connection')
  @ApiOperation({ summary: 'Connect or update Figma personal access token' })
  @ApiBody({ type: PutFigmaConnectionDto })
  @ApiOkResponse({
    description: 'Connection verified and stored',
    type: FigmaConnectionDataDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Figma token verification failed',
    type: ApiErrorBodyDto,
  })
  @ApiUnprocessableEntityResponse({
    description: 'Invalid token format',
    type: ApiErrorBodyDto,
  })
  @ApiBadGatewayResponse({
    description: 'Figma API unavailable',
    type: ApiErrorBodyDto,
  })
  @ApiForbiddenResponse({ description: 'Insufficient permissions', type: ApiErrorBodyDto })
  @UsePipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      exceptionFactory: () =>
        new UnprocessableEntityException({
          code: API_ERROR_CODES.FIGMA_TOKEN_INVALID,
          message: 'Personal access token is invalid or malformed.',
        }),
    }),
  )
  updateConnection(
    @CurrentUser() user: JwtPayload,
    @Body() dto: PutFigmaConnectionDto,
  ): Promise<FigmaConnectionResponse> {
    return this.figmaConnectionService.connect(user.sub, dto.personalAccessToken);
  }

  @Delete('connection')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Disconnect Figma credentials' })
  @ApiNoContentResponse({ description: 'Connection removed (idempotent)' })
  @ApiUnauthorizedResponse({ description: 'Authentication required', type: ApiErrorBodyDto })
  @ApiForbiddenResponse({ description: 'Insufficient permissions', type: ApiErrorBodyDto })
  async deleteConnection(@CurrentUser() user: JwtPayload): Promise<void> {
    await this.figmaConnectionService.disconnect(user.sub);
  }
}
