import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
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
import { calculateCycleKey, calculateCashback } from '@kiiro/shared';

export interface CreateTransactionDto {
  userId: string;
  paymentToolId: string;
  paymentMethodId?: string;
  channelId: string;
  originalAmount: number;
  transactionDate: string; // YYYY-MM-DD or ISO
  walletIds: string[];
  note?: string;
}

@Injectable()
export class TransactionsService {
  constructor(private readonly dataSource: DataSource) {}

  async createTransaction(dto: CreateTransactionDto): Promise<Transaction> {
    const {
      userId,
      paymentToolId,
      paymentMethodId,
      channelId,
      originalAmount,
      transactionDate,
      walletIds,
      note,
    } = dto;

    if (!walletIds || walletIds.length === 0) {
      throw new BadRequestException('交易必須至少歸屬於一個帳本');
    }
    if (originalAmount <= 0) {
      throw new BadRequestException('消費金額必須大於 0');
    }

    const txDate = new Date(transactionDate);
    if (isNaN(txDate.getTime())) {
      throw new BadRequestException('無效的消費日期');
    }

    return await this.dataSource.transaction(async (manager) => {
      const tool = await manager.findOne(PaymentTool, { where: { id: paymentToolId } });
      if (!tool) throw new NotFoundException('找不到指定付款工具');

      if (tool.requiresFundingCard && !paymentMethodId) {
        throw new BadRequestException(`${tool.name} 需要選擇綁定之信用卡或帳戶`);
      }

      let card: PaymentMethod | null = null;
      let cycleKey = `${txDate.getFullYear()}-${String(txDate.getMonth() + 1).padStart(2, '0')}`;
      let cashbackAmount = 0;
      let netAmount = originalAmount;
      let appliedRule: CashbackRule | null = null;
      let appliedBonus = 0;

      if (paymentMethodId) {
        card = await manager.findOne(PaymentMethod, {
          where: { id: paymentMethodId },
          relations: ['rules'],
        });
        if (!card) throw new NotFoundException('找不到指定信用卡');

        cycleKey = calculateCycleKey(txDate, card.billingStatementDay || 10);

        const txDateStr = txDate.toISOString().slice(0, 10);
        // 尋找符合通路的加碼規則，且必須在活動起訖期間內
        const matchedRule = card.rules?.find((r) => {
          if (r.channelId && r.channelId !== channelId) return false;
          if (r.paymentToolId && r.paymentToolId !== paymentToolId) return false;
          if (r.startDate && txDateStr < r.startDate) return false;
          if (r.endDate && txDateStr > r.endDate) return false;
          return true;
        });

        let usedBonusCap = 0;
        let summary = await manager.findOne(CardCycleSummary, {
          where: { paymentMethodId: card.id, cycleKey },
        });

        if (!summary) {
          summary = manager.create(CardCycleSummary, {
            paymentMethodId: card.id,
            cycleKey,
            totalSpent: 0,
            totalCashback: 0,
          });
          summary = await manager.save(CardCycleSummary, summary);
        }

        if (matchedRule) {
          const ruleUsage = await manager.findOne(CardCycleRuleUsage, {
            where: { cardCycleSummaryId: summary.id, cashbackRuleId: matchedRule.id },
          });
          usedBonusCap = ruleUsage ? Number(ruleUsage.usedCap) : 0;
        }

        const calc = calculateCashback({
          amount: originalAmount,
          baseRate: Number(card.defaultCashbackRate || 0),
          bonusRate: matchedRule ? Number(matchedRule.rate || 0) : 0,
          bonusCap: matchedRule?.maxCashback ? Number(matchedRule.maxCashback) : undefined,
          usedBonusCap,
        });

        cashbackAmount = calc.cashbackAmount;
        netAmount = calc.netAmount;
        appliedBonus = calc.appliedBonusCashback;
        appliedRule = matchedRule || null;

        // 更新卡片週期彙總
        summary.totalSpent = Number(summary.totalSpent) + originalAmount;
        summary.totalCashback = Number(summary.totalCashback) + cashbackAmount;
        await manager.save(CardCycleSummary, summary);

        // 更新加碼額度已用量
        if (matchedRule && appliedBonus > 0) {
          let ruleUsage = await manager.findOne(CardCycleRuleUsage, {
            where: { cardCycleSummaryId: summary.id, cashbackRuleId: matchedRule.id },
          });
          if (!ruleUsage) {
            ruleUsage = manager.create(CardCycleRuleUsage, {
              cardCycleSummaryId: summary.id,
              cashbackRuleId: matchedRule.id,
              usedCap: 0,
            });
          }
          ruleUsage.usedCap = Number(ruleUsage.usedCap) + appliedBonus;
          await manager.save(CardCycleRuleUsage, ruleUsage);
        }
      }

      const channel = await manager.findOne(Channel, { where: { id: channelId } });
      const channelName = channel ? channel.name : '未分類';
      const paymentSnapshot = card
        ? `${tool.name} (${card.bankName}${card.cardName})`
        : tool.name;

      const transaction = manager.create(Transaction, {
        userId,
        paymentToolId,
        paymentMethodId: card?.id || undefined,
        channelId,
        appliedRuleId: appliedRule?.id || undefined,
        originalAmount,
        cashbackAmount,
        netAmount,
        transactionDate: txDate,
        cycleKey,
        paymentSnapshot,
        channelSnapshot: channelName,
        note: note || '',
      });

      const savedTx = await manager.save(Transaction, transaction);

      // 建立多帳本關聯 (第一個為 primary)
      const twRecords = walletIds.map((walletId, idx) =>
        manager.create(TransactionWallet, {
          transactionId: savedTx.id,
          walletId,
          isPrimary: idx === 0,
        }),
      );
      await manager.save(TransactionWallet, twRecords);

      savedTx.wallets = twRecords;
      return savedTx;
    });
  }

  async findWalletTransactions(
    walletId: string,
    startDate?: string,
    endDate?: string,
  ): Promise<Transaction[]> {
    const qb = this.dataSource
      .getRepository(Transaction)
      .createQueryBuilder('tx')
      .innerJoin('tx.wallets', 'tw', 'tw.walletId = :walletId', { walletId })
      .leftJoinAndSelect('tx.channel', 'channel')
      .leftJoinAndSelect('tx.paymentTool', 'tool')
      .leftJoinAndSelect('tx.paymentMethod', 'card')
      .leftJoinAndSelect('tx.wallets', 'allTw')
      .leftJoinAndSelect('allTw.wallet', 'wallet')
      .orderBy('tx.transactionDate', 'DESC')
      .addOrderBy('tx.createdAt', 'DESC');

    if (startDate) {
      qb.andWhere('tx.transactionDate >= :startDate', { startDate });
    }
    if (endDate) {
      qb.andWhere('tx.transactionDate <= :endDate', { endDate });
    }

    return qb.getMany();
  }

  async getCalendarSummary(walletId: string, yearMonth: string) {
    const startDate = `${yearMonth}-01`;
    const [y, m] = yearMonth.split('-').map(Number);
    const lastDay = new Date(y, m, 0).getDate();
    const endDate = `${yearMonth}-${String(lastDay).padStart(2, '0')} 23:59:59`;

    const txs = await this.findWalletTransactions(walletId, startDate, endDate);

    const dailyMap: Record<string, { totalSpent: number; totalCashback: number; count: number }> =
      {};
    const channelMap: Record<string, { name: string; amount: number }> = {};

    let totalMonthSpent = 0;
    let totalMonthCashback = 0;

    for (const tx of txs) {
      const dateKey =
        tx.transactionDate instanceof Date
          ? tx.transactionDate.toISOString().slice(0, 10)
          : String(tx.transactionDate).slice(0, 10);
      const spent = Number(tx.originalAmount);
      const cashback = Number(tx.cashbackAmount);

      totalMonthSpent += spent;
      totalMonthCashback += cashback;

      if (!dailyMap[dateKey]) {
        dailyMap[dateKey] = { totalSpent: 0, totalCashback: 0, count: 0 };
      }
      dailyMap[dateKey].totalSpent += spent;
      dailyMap[dateKey].totalCashback += cashback;
      dailyMap[dateKey].count += 1;

      const chName = tx.channelSnapshot || '其他';
      if (!channelMap[chName]) {
        channelMap[chName] = { name: chName, amount: 0 };
      }
      channelMap[chName].amount += spent;
    }

    const channelBreakdown = Object.values(channelMap).map((item) => ({
      ...item,
      percentage: totalMonthSpent > 0 ? Math.round((item.amount / totalMonthSpent) * 100) : 0,
    }));

    return {
      yearMonth,
      totalMonthSpent,
      totalMonthCashback,
      daily: dailyMap,
      channelBreakdown,
      transactions: txs,
    };
  }
}
