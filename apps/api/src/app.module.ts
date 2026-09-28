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

import { WalletsModule } from './modules/wallets/wallets.module.js';
import { ChannelsModule } from './modules/channels/channels.module.js';
import { PaymentMethodsModule } from './modules/payment-methods/payment-methods.module.js';
import { TransactionsModule } from './modules/transactions/transactions.module.js';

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
    WalletsModule,
    ChannelsModule,
    PaymentMethodsModule,
    TransactionsModule,
  ],
})
export class AppModule {}
