import { Controller, Get, Post, Patch, Body, Query } from '@nestjs/common';
import { UsersService, UserProfileDto, GoogleLoginResultDto } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('auth/google/config')
  async getGoogleConfig(): Promise<{ clientId: string }> {
    return this.usersService.getGoogleConfig();
  }

  @Post('auth/google')
  async loginWithGoogle(
    @Body() body: { credential: string },
  ): Promise<GoogleLoginResultDto> {
    return this.usersService.loginWithGoogle(body.credential);
  }

  @Get('me')
  async getProfile(@Query('userId') userId?: string): Promise<UserProfileDto> {
    return this.usersService.getProfile(userId || 'default-user');
  }

  @Patch('me')
  async updateProfile(
    @Body() body: { displayName?: string; userId?: string },
  ): Promise<UserProfileDto> {
    return this.usersService.updateProfile(body.userId || 'default-user', {
      displayName: body.displayName,
    });
  }
}
