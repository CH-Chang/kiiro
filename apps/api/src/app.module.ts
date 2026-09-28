import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  User,
  Wallet,
  WalletMember,
  Channel,
  PaymentTool,
  PaymentMethod,
  CashbackRule,
  Transaction,
  TransactionWallet,
  CardCycleSummary,
  CardCycleRuleUsage,
} from './database/entities/index.js';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:54322/postgres',
      entities: [
        User,
        Wallet,
        WalletMember,
        Channel,
        PaymentTool,
        PaymentMethod,
        CashbackRule,
        Transaction,
        TransactionWallet,
        CardCycleSummary,
        CardCycleRuleUsage,
      ],
      synchronize: process.env.NODE_ENV !== 'production',
      logging: false,
    }),
  ],
})
export class AppModule {}
