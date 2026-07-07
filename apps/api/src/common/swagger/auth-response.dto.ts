import { ApiProperty } from '@nestjs/swagger';

export class AuthUserDto {
  @ApiProperty({ example: 'u1' })
  id!: string;

  @ApiProperty({ example: 'designer@test.com' })
  email!: string;

  @ApiProperty({ example: 'Designer User' })
  displayName!: string;

  @ApiProperty({ example: ['user'], type: [String] })
  roles!: string[];
}

export class LoginResponseDto {
  @ApiProperty({ description: 'JWT access token' })
  accessToken!: string;

  @ApiProperty({ example: 86400, description: 'Token lifetime in seconds' })
  expiresIn!: number;

  @ApiProperty({ type: AuthUserDto })
  user!: AuthUserDto;
}

export class MeResponseDto extends AuthUserDto {}

export class ApiErrorBodyDto {
  @ApiProperty({ example: 'UNAUTHORIZED' })
  code!: string;

  @ApiProperty({ example: 'Authentication required' })
  message!: string;
}

export class ForbiddenErrorBodyDto {
  @ApiProperty({ example: 'FORBIDDEN' })
  code!: string;

  @ApiProperty({ example: 'You do not have access to this resource' })
  message!: string;
}

export class NotImplementedErrorBodyDto {
  @ApiProperty({ example: 'NOT_IMPLEMENTED' })
  code!: string;

  @ApiProperty({ example: 'Validation jobs is not yet implemented' })
  message!: string;
}
