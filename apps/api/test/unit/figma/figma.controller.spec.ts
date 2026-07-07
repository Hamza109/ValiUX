import { FigmaController } from '../../../src/modules/figma/figma.controller';
import { FigmaConnectionService } from '../../../src/modules/figma/figma-connection.service';
import type { JwtPayload } from '../../../src/modules/auth/types/jwt-payload';

describe('FigmaController', () => {
  const mockService = {
    getStatus: jest.fn(),
    connect: jest.fn(),
    disconnect: jest.fn(),
  };
  const controller = new FigmaController(mockService as unknown as FigmaConnectionService);
  const user = {
    sub: 'user-1',
    email: 'a@b.com',
    displayName: 'User',
    roles: ['user'],
    jti: 'jti',
    exp: 9999999999,
    iat: 1,
  } as JwtPayload;

  beforeEach(() => jest.clearAllMocks());

  it('delegates getConnection to service', async () => {
    mockService.getStatus.mockResolvedValue({ connected: false, status: null, lastVerifiedAt: null });
    await controller.getConnection(user);
    expect(mockService.getStatus).toHaveBeenCalledWith('user-1');
  });

  it('delegates updateConnection to service.connect', async () => {
    mockService.connect.mockResolvedValue({ connected: true, status: 'active', lastVerifiedAt: null });
    await controller.updateConnection(user, { personalAccessToken: 'figd_valid_test' });
    expect(mockService.connect).toHaveBeenCalledWith('user-1', 'figd_valid_test');
  });

  it('delegates deleteConnection to service.disconnect', async () => {
    await controller.deleteConnection(user);
    expect(mockService.disconnect).toHaveBeenCalledWith('user-1');
  });
});
