import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { WalletsService } from './wallets.service.js';
import { WalletRole } from '@kiiro/shared';

@Controller('wallets')
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  @Get()
  async getWallets(@Query('userId') userId: string) {
    return this.walletsService.findUserWallets(userId || 'default-user');
  }

  @Post()
  async createWallet(
    @Body()
    body: {
      userId: string;
      name: string;
      isShared?: boolean;
      isBillingEnabled?: boolean;
      billingDay?: number;
    },
  ) {
    return this.walletsService.createWallet(
      body.userId || 'default-user',
      body.name,
      body.isShared,
      body.isBillingEnabled,
      body.billingDay,
    );
  }

  @Patch(':id')
  async updateWallet(
    @Param('id') id: string,
    @Body()
    body: {
      name?: string;
      isShared?: boolean;
      isBillingEnabled?: boolean;
      billingDay?: number | null;
    },
  ) {
    return this.walletsService.updateWallet(
      id,
      body.name,
      body.isShared,
      body.isBillingEnabled,
      body.billingDay,
    );
  }

  @Delete(':id')
  async deleteWallet(
    @Param('id') id: string,
    @Query('userId') userId: string,
  ) {
    return this.walletsService.deleteWallet(id, userId || 'default-user');
  }

  @Post('join')
  async joinWallet(@Body() body: { userId: string; inviteCode: string }) {
    return this.walletsService.joinByInviteCode(body.userId || 'default-user', body.inviteCode);
  }

  @Get(':id/members')
  async getMembers(@Param('id') id: string) {
    return this.walletsService.getWalletMembers(id);
  }

  @Post(':id/members')
  async addMember(
    @Param('id') id: string,
    @Body() body: { displayName: string; email: string; role: WalletRole },
  ) {
    return this.walletsService.addMember(id, body.displayName, body.email, body.role);
  }

  @Patch(':id/members/:memberId')
  async updateMemberRole(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
    @Body() body: { role: WalletRole },
  ) {
    return this.walletsService.updateMemberRole(id, memberId, body.role);
  }

  @Delete(':id/members/:memberId')
  async removeMember(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
  ) {
    return this.walletsService.removeMember(id, memberId);
  }

  @Get(':id/summary')
  async getSummary(@Param('id') id: string) {
    return this.walletsService.getWalletSummary(id);
  }

  @Get(':id/statement')
  async getStatement(
    @Param('id') id: string,
    @Query('cycleKey') cycleKey?: string,
  ) {
    return this.walletsService.getWalletStatement(id, cycleKey);
  }
}

