import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { WalletsService } from './wallets.service.js';

@Controller('wallets')
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  @Get()
  async getWallets(@Query('userId') userId: string) {
    return this.walletsService.findUserWallets(userId || 'default-user');
  }

  @Post()
  async createWallet(
    @Body() body: { userId: string; name: string; isShared?: boolean },
  ) {
    return this.walletsService.createWallet(body.userId, body.name, body.isShared);
  }

  @Post('join')
  async joinWallet(@Body() body: { userId: string; inviteCode: string }) {
    return this.walletsService.joinByInviteCode(body.userId, body.inviteCode);
  }
}
