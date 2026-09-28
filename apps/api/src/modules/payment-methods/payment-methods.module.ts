import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  PaymentTool,
  PaymentMethod,
  CashbackRule,
  CardCycleSummary,
  CardCycleRuleUsage,
  Bank,
} from '../../database/entities/index.js';
import { PaymentMethodsService } from './payment-methods.service.js';
import { PaymentMethodsController } from './payment-methods.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PaymentTool,
      PaymentMethod,
      CashbackRule,
      CardCycleSummary,
      CardCycleRuleUsage,
      Bank,
    ]),
  ],
  controllers: [PaymentMethodsController],
  providers: [PaymentMethodsService],
  exports: [PaymentMethodsService],
})
export class PaymentMethodsModule {}
