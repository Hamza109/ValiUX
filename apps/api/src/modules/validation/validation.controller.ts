import { Body, Controller, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiBadGatewayResponse,
  ApiAcceptedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import {
  ApiErrorBodyDto,
} from '../../common/swagger/auth-response.dto';
import type { JwtPayload } from '../auth/types/jwt-payload';
import { CreateValidationDto } from './dto/create-validation.dto';
import { ValidationService } from './validation.service';

@ApiTags('Validations')
@ApiBearerAuth('access-token')
@Roles('user')
@UseGuards(RolesGuard)
@Controller('validations')
export class ValidationController {
  constructor(private readonly validationService: ValidationService) {}

  @Post()
  @HttpCode(202)
  @ApiOperation({ summary: 'Create validation job from Figma frame URL' })
  @ApiUnauthorizedResponse({ description: 'Authentication required or Figma auth failed' })
  @ApiForbiddenResponse({ description: 'Insufficient permissions', type: ApiErrorBodyDto })
  @ApiBadRequestResponse({
    description: 'Invalid URL, frame required, or Figma not connected',
    type: ApiErrorBodyDto,
  })
  @ApiNotFoundResponse({ description: 'Figma file not found', type: ApiErrorBodyDto })
  @ApiBadGatewayResponse({ description: 'Figma API unavailable', type: ApiErrorBodyDto })
  @ApiAcceptedResponse({
    description: 'Validation job queued',
    schema: {
      example: {
        success: true,
        data: {
          jobId: '550e8400-e29b-41d4-a716-446655440000',
          status: 'queued',
          figmaFileId: 'abc123',
          figmaNodeId: '1:2',
          pollUrl: '/v1/validations/550e8400-e29b-41d4-a716-446655440000',
        },
      },
    },
  })
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateValidationDto) {
    return this.validationService.createForUser(user.sub, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List validation jobs for authenticated user' })
  @ApiUnauthorizedResponse({ description: 'Authentication required' })
  @ApiForbiddenResponse({ description: 'Insufficient permissions', type: ApiErrorBodyDto })
  list(
    @CurrentUser() user: JwtPayload,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedPage = page ? Number(page) : undefined;
    const parsedLimit = limit ? Number(limit) : undefined;
    return this.validationService.listForUser(user.sub, {
      page: parsedPage,
      limit: parsedLimit,
    });
  }

  @Get(':jobId')
  @ApiOperation({ summary: 'Get validation job status' })
  @ApiParam({ name: 'jobId', description: 'Validation job identifier' })
  @ApiUnauthorizedResponse({ description: 'Authentication required' })
  @ApiForbiddenResponse({ description: 'Access denied — not resource owner', type: ApiErrorBodyDto })
  @ApiNotFoundResponse({ description: 'Validation job not found', type: ApiErrorBodyDto })
  @ApiOkResponse({
    description: 'Validation job status',
    schema: {
      example: {
        success: true,
        data: {
          jobId: '550e8400-e29b-41d4-a716-446655440000',
          status: 'running',
          progress: { stage: 'design_extraction', percentComplete: 38 },
          startedAt: '2026-07-06T10:00:00.000Z',
        },
      },
    },
  })
  getJob(@Param('jobId') jobId: string, @CurrentUser() user: JwtPayload) {
    return this.validationService.getJobForUser(user.sub, jobId);
  }
}
