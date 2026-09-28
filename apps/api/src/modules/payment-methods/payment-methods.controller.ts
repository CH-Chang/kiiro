import { Controller, Get, Post, Body, Query, Param } from '@nestjs/common';
import { PaymentMethodsService } from './payment-methods.service.js';

@Controller('payment-methods')
export class PaymentMethodsController {
  constructor(private readonly service: PaymentMethodsService) {}

  @Get('tools')
  async getTools() {
    return this.service.getTools();
  }

  @Get('cards')
  async getCards(@Query('userId') userId: string) {
    return this.service.getUserCards(userId || 'default-user');
  }

  @Post('cards')
  async createCard(
    @Body()
    body: {
      userId: string;
      bankName: string;
      cardName: string;
      billingCycleDay: number;
      baseCashbackRate: number;
      cardColor?: string;
      last4Digits?: string;
    },
  ) {
    return this.service.createCard(body.userId || 'default-user', body);
  }

  @Post('cards/:id/rules')
  async addRule(
    @Param('id') id: string,
    @Body()
    body: {
      name: string;
      bonusRate: number;
      monthlyCap?: number;
      channelId?: string;
      startDate?: string;
      endDate?: string;
    },
  ) {
    return this.service.addRule(id, body);
  }

  @Get('cards/summaries')
  async getSummaries(
    @Query('userId') userId: string,
    @Query('cycleKey') cycleKey: string,
  ) {
    return this.service.getCardSummaries(userId || 'default-user', cycleKey);
  }
}
