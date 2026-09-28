import { Injectable, OnModuleInit, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  PaymentTool,
  PaymentMethod,
  CashbackRule,
  CardCycleSummary,
} from '../../database/entities/index.js';

@Injectable()
export class PaymentMethodsService implements OnModuleInit {
  constructor(
    @InjectRepository(PaymentTool)
    private readonly toolRepo: Repository<PaymentTool>,
    @InjectRepository(PaymentMethod)
    private readonly cardRepo: Repository<PaymentMethod>,
    @InjectRepository(CashbackRule)
    private readonly ruleRepo: Repository<CashbackRule>,
    @InjectRepository(CardCycleSummary)
    private readonly summaryRepo: Repository<CardCycleSummary>,
  ) {}

  async onModuleInit() {
    const count = await this.toolRepo.count();
    if (count === 0) {
      const defaultTools = [
        { name: 'LINE Pay', icon: 'line_pay', requiresPaymentMethod: true },
        { name: '街口支付', icon: 'jkopay', requiresPaymentMethod: true },
        { name: 'Apple Pay', icon: 'apple', requiresPaymentMethod: true },
        { name: '實體信用卡', icon: 'credit_card', requiresPaymentMethod: true },
        { name: '現金', icon: 'payments', requiresPaymentMethod: false },
      ];
      for (const t of defaultTools) {
        await this.toolRepo.save(this.toolRepo.create(t));
      }
    }
  }

  async getTools(): Promise<PaymentTool[]> {
    return this.toolRepo.find();
  }

  async getUserCards(userId: string): Promise<PaymentMethod[]> {
    return this.cardRepo.find({
      where: { userId },
      relations: ['rules', 'rules.channel'],
      order: { bankName: 'ASC', cardName: 'ASC' },
    });
  }

  async createCard(
    userId: string,
    dto: {
      bankName: string;
      cardName: string;
      billingCycleDay: number;
      baseCashbackRate: number;
      cardColor?: string;
      last4Digits?: string;
    },
  ): Promise<PaymentMethod> {
    const card = this.cardRepo.create({
      userId,
      ...dto,
      baseCashbackRate: Number(dto.baseCashbackRate),
      billingCycleDay: Number(dto.billingCycleDay),
    });
    return this.cardRepo.save(card);
  }

  async addRule(
    paymentMethodId: string,
    dto: {
      name: string;
      bonusRate: number;
      monthlyCap?: number;
      channelId?: string;
      startDate?: string;
      endDate?: string;
    },
  ): Promise<CashbackRule> {
    const card = await this.cardRepo.findOne({ where: { id: paymentMethodId } });
    if (!card) {
      throw new NotFoundException('找不到指定信用卡');
    }
    const rule = this.ruleRepo.create({
      paymentMethodId,
      name: dto.name,
      bonusRate: Number(dto.bonusRate),
      monthlyCap: dto.monthlyCap !== undefined ? Number(dto.monthlyCap) : undefined,
      channelId: dto.channelId,
      startDate: dto.startDate,
      endDate: dto.endDate,
    });
    return this.ruleRepo.save(rule);
  }

  async getCardSummaries(userId: string, cycleKey: string) {
    const cards = await this.getUserCards(userId);
    const cardIds = cards.map((c) => c.id);
    if (cardIds.length === 0) return [];

    const summaries = await this.summaryRepo
      .createQueryBuilder('summary')
      .leftJoinAndSelect('summary.ruleUsages', 'ruleUsages')
      .where('summary.paymentMethodId IN (:...cardIds)', { cardIds })
      .andWhere('summary.cycleKey = :cycleKey', { cycleKey })
      .getMany();

    return cards.map((card) => {
      const summary = summaries.find((s) => s.paymentMethodId === card.id);
      return {
        card,
        cycleKey,
        totalSpent: summary ? Number(summary.totalSpent) : 0,
        totalCashback: summary ? Number(summary.totalCashback) : 0,
        ruleUsages: summary?.ruleUsages || [],
      };
    });
  }
}
