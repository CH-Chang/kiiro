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
  ChannelCategory,
  Bank,
} from './database/entities/index.js';

import { WalletsModule } from './modules/wallets/wallets.module.js';
import { ChannelsModule } from './modules/channels/channels.module.js';
import { PaymentMethodsModule } from './modules/payment-methods/payment-methods.module.js';
import { TransactionsModule } from './modules/transactions/transactions.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { SeedService } from './database/seed.service.js';

const isPostgres = process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('postgres');

@Module({
  imports: [
    TypeOrmModule.forRoot(
      isPostgres
        ? {
            type: 'postgres',
            url: process.env.DATABASE_URL,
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
              ChannelCategory,
              Bank,
            ],
            synchronize: true,
            logging: false,
          }
        : {
            type: 'sqlite',
            database: 'kiiro.sqlite',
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
              ChannelCategory,
              Bank,
            ],
            synchronize: true,
            logging: false,
          },
    ),
    WalletsModule,
    ChannelsModule,
    PaymentMethodsModule,
    TransactionsModule,
    UsersModule,
  ],
  providers: [SeedService],
})
export class AppModule {}
