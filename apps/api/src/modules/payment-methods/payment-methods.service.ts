import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  PaymentTool,
  PaymentMethod,
  CashbackRule,
  CardCycleSummary,
} from '../../database/entities/index.js';

@Injectable()
export class PaymentMethodsService {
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
      billingCycleDay?: number;
      billingStatementDay?: number;
      baseCashbackRate?: number;
      defaultCashbackRate?: number;
      last4Digits?: string;
      cardLastFour?: string;
    },
  ): Promise<PaymentMethod> {
    const card = this.cardRepo.create({
      userId,
      bankName: dto.bankName,
      cardName: dto.cardName,
      cardLastFour: dto.cardLastFour || dto.last4Digits || '8888',
      billingStatementDay: Number(dto.billingStatementDay || dto.billingCycleDay || 10),
      defaultCashbackRate: Number(dto.defaultCashbackRate ?? dto.baseCashbackRate ?? 0.5),
    });
    return this.cardRepo.save(card);
  }

  async addRule(
    paymentMethodId: string,
    dto: {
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
  ): Promise<CashbackRule> {
    const card = await this.cardRepo.findOne({ where: { id: paymentMethodId } });
    if (!card) {
      throw new NotFoundException('找不到指定信用卡');
    }
    const rule = this.ruleRepo.create({
      paymentMethodId,
      campaignName: dto.campaignName || dto.name || '加碼活動',
      rate: Number(dto.rate ?? dto.bonusRate ?? 0),
      maxCashback:
        dto.maxCashback !== undefined
          ? Number(dto.maxCashback)
          : dto.monthlyCap !== undefined
          ? Number(dto.monthlyCap)
          : undefined,
      channelId: dto.channelId,
      paymentToolId: dto.paymentToolId,
      startDate: dto.startDate || '2026-01-01',
      endDate: dto.endDate || '2026-12-31',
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
