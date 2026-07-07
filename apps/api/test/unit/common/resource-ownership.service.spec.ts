import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ResourceOwnershipService } from '../../../src/common/services/resource-ownership.service';
import type { ValidationJob } from '../../../src/infrastructure/database/entities/validation-job.entity';
import type { Report } from '../../../src/infrastructure/database/entities/report.entity';

describe('ResourceOwnershipService', () => {
  const userAId = '11111111-1111-4111-8111-111111111111';
  const userBId = '22222222-2222-4222-8222-222222222222';
  const jobAId = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaa1';
  const reportBId = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbb2';

  const mockJobRepo = { findById: jest.fn() };
  const mockReportRepo = { findById: jest.fn() };
  let service: ResourceOwnershipService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ResourceOwnershipService(
      mockJobRepo as never,
      mockReportRepo as never,
    );
  });

  it('assertJobOwner throws 404 when job is missing', async () => {
    mockJobRepo.findById.mockResolvedValue(null);
    await expect(service.assertJobOwner(userAId, jobAId)).rejects.toThrow(NotFoundException);
  });

  it('assertJobOwner throws 403 when user is not owner', async () => {
    mockJobRepo.findById.mockResolvedValue({ id: jobAId, userId: userBId } as ValidationJob);
    await expect(service.assertJobOwner(userAId, jobAId)).rejects.toThrow(ForbiddenException);
    try {
      await service.assertJobOwner(userAId, jobAId);
    } catch (error) {
      const response = (error as ForbiddenException).getResponse() as { code: string };
      expect(response.code).toBe('FORBIDDEN');
    }
  });

  it('assertJobOwner succeeds when user is owner', async () => {
    mockJobRepo.findById.mockResolvedValue({ id: jobAId, userId: userAId } as ValidationJob);
    await expect(service.assertJobOwner(userAId, jobAId)).resolves.toBeUndefined();
  });

  it('assertReportOwner throws 404 when report is missing', async () => {
    mockReportRepo.findById.mockResolvedValue(null);
    await expect(service.assertReportOwner(userAId, reportBId)).rejects.toThrow(NotFoundException);
  });

  it('assertReportOwner throws 403 when user is not owner', async () => {
    mockReportRepo.findById.mockResolvedValue({ id: reportBId, userId: userBId } as Report);
    await expect(service.assertReportOwner(userAId, reportBId)).rejects.toThrow(ForbiddenException);
  });
});
