import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Query,
  Param,
} from '@nestjs/common';
import { PaymentMethodsService } from './payment-methods.service.js';

@Controller('payment-methods')
export class PaymentMethodsController {
  constructor(private readonly service: PaymentMethodsService) {}

  @Get('tools')
  async getTools() {
    return this.service.getTools();
  }

  @Get('banks')
  async getBanks() {
    return this.service.getBanks();
  }

  // 取得系統卡片產品庫 (所有使用者皆可查詢)
  @Get('catalog')
  async getCatalog() {
    return this.service.getCatalog();
  }

  // 新增收錄至卡片庫 (系統卡片)
  @Post('catalog')
  async createCatalogCard(
    @Body()
    body: {
      bankId?: string;
      bankName: string;
      cardName: string;
      billingCycleDay?: number;
      billingStatementDay?: number;
      baseCashbackRate?: number;
      defaultCashbackRate?: number;
      cardColor?: string;
      imageUrl?: string;
    },
  ) {
    return this.service.createCatalogCard(body);
  }

  @Get('cards')
  async getCards(@Query('userId') userId: string) {
    return this.service.getUserCards(userId || 'default-user');
  }

  @Get('cards/:id')
  async getCard(@Param('id') id: string) {
    return this.service.getCard(id);
  }

  @Post('cards')
  async createCard(
    @Body()
    body: {
      userId?: string;
      catalogCardId?: string;
      bankId?: string;
      bankName?: string;
      cardName?: string;
      billingCycleDay?: number;
      billingStatementDay?: number;
      baseCashbackRate?: number;
      defaultCashbackRate?: number;
      cardColor?: string;
      imageUrl?: string;
      last4Digits?: string;
      cardLastFour?: string;
      expiryDate?: string;
      note?: string;
    },
  ) {
    return this.service.createCard(body.userId || 'default-user', body);
  }

  @Patch('cards/:id')
  async updateCard(
    @Param('id') id: string,
    @Body()
    body: {
      bankId?: string;
      bankName?: string;
      cardName?: string;
      billingCycleDay?: number;
      billingStatementDay?: number;
      baseCashbackRate?: number;
      defaultCashbackRate?: number;
      cardColor?: string;
      imageUrl?: string;
      isDiscontinued?: boolean;
      last4Digits?: string;
      cardLastFour?: string;
      expiryDate?: string;
      note?: string;
    },
  ) {
    return this.service.updateCard(id, body);
  }

  @Delete('cards/:id')
  async deleteCard(@Param('id') id: string) {
    return this.service.deleteCard(id);
  }

  @Post('cards/:id/rules')
  async addRule(
    @Param('id') id: string,
    @Body()
    body: {
      name?: string;
      campaignName?: string;
      rate?: number;
      bonusRate?: number;
      monthlyCap?: number;
      maxCashback?: number;
      channelId?: string;
      paymentToolId?: string;
      startDate?: string;
      endDate?: string;
    },
  ) {
    return this.service.addRule(id, body);
  }

  @Patch('rules/:ruleId')
  async updateRule(
    @Param('ruleId') ruleId: string,
    @Body()
    body: {
      name?: string;
      campaignName?: string;
      rate?: number;
      bonusRate?: number;
      monthlyCap?: number;
      maxCashback?: number;
      channelId?: string;
      paymentToolId?: string;
      startDate?: string;
      endDate?: string;
    },
  ) {
    return this.service.updateRule(ruleId, body);
  }

  @Delete('rules/:ruleId')
  async deleteRule(@Param('ruleId') ruleId: string) {
    return this.service.deleteRule(ruleId);
  }

  @Get('cards/summaries')
  async getSummaries(
    @Query('userId') userId: string,
    @Query('cycleKey') cycleKey: string,
  ) {
    return this.service.getCardSummaries(userId || 'default-user', cycleKey);
  }
}
