import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { API_ERROR_CODES } from '@ux-validator/shared-types';
import type { FigmaFramePreviewResponse, ListFigmaFramesResponse } from '@ux-validator/shared-types';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ApiErrorBodyDto } from '../../common/swagger/auth-response.dto';
import type { JwtPayload } from '../auth/types/jwt-payload';
import { FigmaFramesService } from './figma-frames.service';

const FILE_ID_PATTERN = /^[A-Za-z0-9]{1,128}$/;

@ApiTags('Figma')
@ApiBearerAuth('access-token')
@Roles('user')
@UseGuards(RolesGuard)
@Controller('figma/files')
export class FigmaFramesController {
  constructor(private readonly figmaFramesService: FigmaFramesService) {}

  @Get(':fileId/frames')
  @ApiOperation({ summary: 'List top-level frames for a Figma file' })
  @ApiParam({ name: 'fileId', description: 'Figma file key' })
  @ApiOkResponse({
    description: 'Frame list with optional preview URLs',
    schema: {
      example: {
        success: true,
        data: {
          frames: [
            {
              id: '1:2',
              name: 'Login Screen',
              pageName: 'Mobile',
              previewUrl: 'https://figma-alpha-api.s3.us-west-2.amazonaws.com/...',
            },
          ],
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Figma not connected or invalid file ID',
    type: ApiErrorBodyDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication required or Figma auth failed',
    type: ApiErrorBodyDto,
  })
  @ApiForbiddenResponse({ description: 'Insufficient permissions', type: ApiErrorBodyDto })
  @ApiNotFoundResponse({
    description: 'File not found or no frames discovered',
    type: ApiErrorBodyDto,
  })
  @ApiBadGatewayResponse({ description: 'Figma API unavailable', type: ApiErrorBodyDto })
  listFrames(
    @CurrentUser() user: JwtPayload,
    @Param('fileId') fileId: string,
  ): Promise<ListFigmaFramesResponse> {
    const trimmed = fileId?.trim() ?? '';
    if (!trimmed || !FILE_ID_PATTERN.test(trimmed)) {
      throw new BadRequestException({
        code: API_ERROR_CODES.VALIDATION_ERROR,
        message: 'Enter a valid Figma file identifier.',
      });
    }

    return this.figmaFramesService.listFramesForUser(user.sub, trimmed);
  }

  @Get(':fileId/preview')
  @ApiOperation({ summary: 'Fetch a rendered preview image for a Figma frame node' })
  @ApiParam({ name: 'fileId', description: 'Figma file key' })
  @ApiOkResponse({
    description: 'Frame preview URL when available',
    schema: {
      example: {
        success: true,
        data: {
          previewUrl: 'https://figma-alpha-api.s3.us-west-2.amazonaws.com/...',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Figma not connected, invalid file ID, or missing node ID',
    type: ApiErrorBodyDto,
  })
  getFramePreview(
    @CurrentUser() user: JwtPayload,
    @Param('fileId') fileId: string,
    @Query('nodeId') nodeId: string,
  ): Promise<FigmaFramePreviewResponse> {
    const trimmedFileId = fileId?.trim() ?? '';
    if (!trimmedFileId || !FILE_ID_PATTERN.test(trimmedFileId)) {
      throw new BadRequestException({
        code: API_ERROR_CODES.VALIDATION_ERROR,
        message: 'Enter a valid Figma file identifier.',
      });
    }

    const trimmedNodeId = nodeId?.trim() ?? '';
    if (!trimmedNodeId) {
      throw new BadRequestException({
        code: API_ERROR_CODES.VALIDATION_ERROR,
        message: 'Enter a valid Figma frame node identifier.',
      });
    }

    return this.figmaFramesService.getFramePreviewForUser(
      user.sub,
      trimmedFileId,
      trimmedNodeId,
    );
  }
}
