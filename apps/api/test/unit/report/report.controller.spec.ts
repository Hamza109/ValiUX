import { HttpException } from '@nestjs/common';
import { ReportController } from '../../../src/modules/report/report.controller';
import { ReportService } from '../../../src/modules/report/report.service';
import type { JwtPayload } from '../../../src/modules/auth/types/jwt-payload';

describe('ReportController', () => {
  const mockReportService = {
    getReportForUser: jest.fn(),
    exportReportForUser: jest.fn(),
  };
  const controller = new ReportController(mockReportService as unknown as ReportService);
  const user: JwtPayload = {
    sub: 'owner-1',
    email: 'a@b.com',
    displayName: 'Test',
    roles: ['user'],
    jti: 'jti-1',
    exp: 9999,
    iat: 1000,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('delegates getReport to ReportService.getReportForUser', async () => {
    mockReportService.getReportForUser.mockRejectedValue(
      new HttpException({ code: 'FORBIDDEN', message: 'denied' }, 403),
    );
    await expect(controller.getReport('report-1', user)).rejects.toThrow(HttpException);
    expect(mockReportService.getReportForUser).toHaveBeenCalledWith('owner-1', 'report-1');
  });

  it('delegates exportReport to ReportService.exportReportForUser', async () => {
    mockReportService.exportReportForUser.mockRejectedValue(
      new HttpException({ code: 'FORBIDDEN', message: 'denied' }, 403),
    );
    await expect(controller.exportReport('report-1', user)).rejects.toThrow(HttpException);
    expect(mockReportService.exportReportForUser).toHaveBeenCalledWith('owner-1', 'report-1');
  });
});
