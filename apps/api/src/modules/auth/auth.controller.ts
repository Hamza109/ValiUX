import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { LoginResponseDto, MeResponseDto } from '../../common/swagger/auth-response.dto';
import type { JwtPayload } from './types/jwt-payload';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @ApiOperation({ summary: 'Authenticate with email and password' })
  @ApiResponse({ status: 201, description: 'Login successful', type: LoginResponseDto })
  @ApiUnauthorizedResponse({ description: 'Invalid email or password' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get authenticated user profile from JWT claims' })
  @ApiResponse({ status: 200, description: 'Current user profile', type: MeResponseDto })
  @ApiUnauthorizedResponse({ description: 'Missing, invalid, expired, or revoked token' })
  getMe(@CurrentUser() user: JwtPayload) {
    return this.authService.getMe(user);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Invalidate the current session token' })
  @ApiNoContentResponse({ description: 'Session revoked successfully' })
  @ApiUnauthorizedResponse({ description: 'Missing, invalid, expired, or revoked token' })
  async logout(@Req() req: Request & { user: JwtPayload }) {
    await this.authService.logout(req.user);
  }
}
