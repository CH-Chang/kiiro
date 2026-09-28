import { Controller, Get, Post, Body, Query, Param } from '@nestjs/common';
import { TransactionsService, CreateTransactionDto } from './transactions.service.js';

@Controller('transactions')
export class TransactionsController {
  constructor(private readonly service: TransactionsService) {}

  @Post()
  async createTransaction(@Body() body: CreateTransactionDto) {
    return this.service.createTransaction(body);
  }

  @Get('wallet/:walletId')
  async getWalletTransactions(
    @Param('walletId') walletId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.service.findWalletTransactions(walletId, startDate, endDate);
  }

  @Get('calendar/:walletId')
  async getCalendar(
    @Param('walletId') walletId: string,
    @Query('yearMonth') yearMonth: string,
  ) {
    return this.service.getCalendarSummary(walletId, yearMonth || '2026-09');
  }
}
