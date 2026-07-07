import { HttpException } from '@nestjs/common';
import { ValidationController } from '../../../src/modules/validation/validation.controller';
import { ValidationService } from '../../../src/modules/validation/validation.service';
import type { JwtPayload } from '../../../src/modules/auth/types/jwt-payload';

describe('ValidationController', () => {
  const mockValidationService = {
    getJobForUser: jest.fn(),
    listForUser: jest.fn(),
    createForUser: jest.fn(),
  };
  const controller = new ValidationController(mockValidationService as unknown as ValidationService);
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

  it('delegates create to ValidationService.createForUser', async () => {
    const dto = { figmaUrl: 'https://www.figma.com/design/abc/Title?node-id=1-2' };
    const createResult = {
      jobId: 'job-1',
      status: 'queued' as const,
      figmaFileId: 'abc',
      figmaNodeId: '1:2',
      pollUrl: '/v1/validations/job-1',
    };
    mockValidationService.createForUser.mockResolvedValue(createResult);
    await expect(controller.create(user, dto)).resolves.toEqual(createResult);
    expect(mockValidationService.createForUser).toHaveBeenCalledWith('owner-1', dto);
  });

  it('delegates list to ValidationService.listForUser', async () => {
    const listResult = { items: [], total: 0, page: 1, limit: 20 };
    mockValidationService.listForUser.mockResolvedValue(listResult);
    await expect(controller.list(user)).resolves.toEqual(listResult);
    expect(mockValidationService.listForUser).toHaveBeenCalledWith('owner-1', {
      page: undefined,
      limit: undefined,
    });
  });

  it('delegates getJob to ValidationService.getJobForUser', async () => {
    mockValidationService.getJobForUser.mockRejectedValue(
      new HttpException({ code: 'FORBIDDEN', message: 'denied' }, 403),
    );
    await expect(controller.getJob('job-1', user)).rejects.toThrow(HttpException);
    expect(mockValidationService.getJobForUser).toHaveBeenCalledWith('owner-1', 'job-1');
  });
});
