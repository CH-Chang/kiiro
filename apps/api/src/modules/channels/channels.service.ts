import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Channel, CashbackRule, Transaction } from '../../database/entities/index.js';

export interface ApplicableCardInfo {
  ruleId: string;
  campaignName: string;
  rate: number;
  maxCashback?: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  paymentMethod: {
    id: string;
    cardName: string;
    bankName: string;
    billingCycleDay: number;
    baseCashbackRate: number;
  };
  paymentTool?: {
    id: string;
    name: string;
    code: string;
  };
}

@Injectable()
export class ChannelsService {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
    @InjectRepository(CashbackRule)
    private readonly cashbackRuleRepo: Repository<CashbackRule>,
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  async findAll(): Promise<Channel[]> {
    return this.channelRepo.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<Channel> {
    const channel = await this.channelRepo.findOne({ where: { id } });
    if (!channel) {
      throw new NotFoundException('找不到此通路');
    }
    return channel;
  }

  async createChannel(
    name: string,
    icon?: string,
    category = 'GENERAL',
  ): Promise<Channel> {
    const trimmed = name?.trim();
    if (!trimmed) {
      throw new BadRequestException('通路名稱不可為空');
    }

    const code = `custom-${Date.now()}`;
    const channel = this.channelRepo.create({
      code,
      name: trimmed,
      icon: icon || 'tag',
      category: category || 'GENERAL',
      isSystem: false,
    });
    return this.channelRepo.save(channel);
  }

  async updateChannel(
    id: string,
    updates: { name?: string; icon?: string; category?: string },
  ): Promise<Channel> {
    const channel = await this.findOne(id);
    if (updates.name !== undefined) {
      const trimmed = updates.name.trim();
      if (!trimmed) {
        throw new BadRequestException('通路名稱不可為空');
      }
      channel.name = trimmed;
    }
    if (updates.icon !== undefined) {
      channel.icon = updates.icon;
    }
    if (updates.category !== undefined) {
      channel.category = updates.category;
    }
    return this.channelRepo.save(channel);
  }

  async deleteChannel(id: string): Promise<{ success: boolean }> {
    const channel = await this.findOne(id);
    // 安全解除交易紀錄與加碼規則對此通路的參照
    await this.cashbackRuleRepo.update({ channelId: id }, { channelId: null as any });
    await this.transactionRepo.update({ channelId: id }, { channelId: null as any });
    await this.channelRepo.remove(channel);
    return { success: true };
  }

  // 反查目前適用/綁定此通路的優惠卡片與活動規則
  async getApplicableCards(channelId: string): Promise<ApplicableCardInfo[]> {
    await this.findOne(channelId); // 確認通路存在

    const today = new Date().toISOString().slice(0, 10);
    const rules = await this.cashbackRuleRepo.find({
      where: { channelId },
      relations: ['paymentMethod', 'paymentTool'],
      order: { rate: 'DESC' },
    });

    return rules.map((r) => {
      const isActive = r.startDate <= today && r.endDate >= today;
      return {
        ruleId: r.id,
        campaignName: r.campaignName,
        rate: Number(r.rate),
        maxCashback: r.maxCashback ? Number(r.maxCashback) : undefined,
        startDate: r.startDate,
        endDate: r.endDate,
        isActive,
        paymentMethod: {
          id: r.paymentMethod.id,
          cardName: r.paymentMethod.cardName,
          bankName: r.paymentMethod.bankName,
          billingCycleDay: r.paymentMethod.billingStatementDay,
          baseCashbackRate: Number(r.paymentMethod.defaultCashbackRate),
        },
        paymentTool: r.paymentTool
          ? {
              id: r.paymentTool.id,
              name: r.paymentTool.name,
              code: r.paymentTool.code,
            }
          : undefined,
      };
    });
  }
}
