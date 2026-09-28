import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Transaction,
  TransactionWallet,
  PaymentTool,
  PaymentMethod,
  Channel,
  CashbackRule,
  CardCycleSummary,
  CardCycleRuleUsage,
} from '../../database/entities/index.js';
import { TransactionsService } from './transactions.service.js';
import { TransactionsController } from './transactions.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Transaction,
      TransactionWallet,
      PaymentTool,
      PaymentMethod,
      Channel,
      CashbackRule,
      CardCycleSummary,
      CardCycleRuleUsage,
    ]),
  ],
  controllers: [TransactionsController],
  providers: [TransactionsService],
  exports: [TransactionsService],
})
export class TransactionsModule {}
