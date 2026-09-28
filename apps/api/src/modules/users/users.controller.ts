import { Controller, Get, Patch, Body, Query } from '@nestjs/common';
import { UsersService, UserProfileDto } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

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
