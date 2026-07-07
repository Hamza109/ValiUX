import { Controller, Get, Param, StreamableFile, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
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
import { ReportService } from './report.service';

@ApiTags('Reports')
@ApiBearerAuth('access-token')
@Roles('user')
@UseGuards(RolesGuard)
@Controller('reports')
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  @Get(':reportId/export')
  @ApiOperation({ summary: 'Export report as PDF' })
  @ApiParam({ name: 'reportId', description: 'Report identifier' })
  @ApiUnauthorizedResponse({ description: 'Authentication required' })
  @ApiForbiddenResponse({ description: 'Access denied — not resource owner', type: ApiErrorBodyDto })
  @ApiResponse({ status: 200, description: 'PDF file download' })
  async exportReport(@Param('reportId') reportId: string, @CurrentUser() user: JwtPayload) {
    const buffer = await this.reportService.exportReportForUser(user.sub, reportId);
    return new StreamableFile(buffer, {
      type: 'application/pdf',
      disposition: `attachment; filename="ux-report-${reportId}.pdf"`,
    });
  }

  @Get(':reportId')
  @ApiOperation({ summary: 'Get report by ID with scores and prioritized findings' })
  @ApiParam({ name: 'reportId', description: 'Report identifier' })
  @ApiUnauthorizedResponse({ description: 'Authentication required' })
  @ApiForbiddenResponse({ description: 'Access denied — not resource owner', type: ApiErrorBodyDto })
  @ApiResponse({ status: 200, description: 'Report detail with scores and findings' })
  getReport(@Param('reportId') reportId: string, @CurrentUser() user: JwtPayload) {
    return this.reportService.getReportForUser(user.sub, reportId);
  }
}
