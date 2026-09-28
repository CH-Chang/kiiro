import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TransactionsService, CreateTransactionDto } from '../../src/modules/transactions/transactions.service.js';
import {
  PaymentTool,
  PaymentMethod,
  Channel,
  CashbackRule,
  CardCycleSummary,
  CardCycleRuleUsage,
} from '../../src/database/entities/index.js';
import { PaymentToolCode } from '@kiiro/shared';

describe('TransactionsService Business Logic', () => {
  let service: TransactionsService;
  let mockManager: any;
  let mockDataSource: any;

  beforeEach(() => {
    mockManager = {
      findOne: vi.fn(),
      find: vi.fn(),
      create: vi.fn((entity, data) => Object.assign(new entity(), data)),
      save: vi.fn(async (entity, data) => {
        if (Array.isArray(data)) {
          return data.map((item, idx) => ({ id: `id-${idx}`, ...item }));
        }
        return { id: 'saved-id', ...data };
      }),
    };

    mockDataSource = {
      transaction: vi.fn(async (cb) => cb(mockManager)),
      getRepository: vi.fn(),
    };

    service = new TransactionsService(mockDataSource);
  });

  it('should apply bonus cashback when transaction date is within rule active period', async () => {
    const mockTool = new PaymentTool();
    mockTool.id = 'pt-linepay';
    mockTool.code = PaymentToolCode.LINE_PAY;
    mockTool.name = 'LINE Pay';
    mockTool.requiresFundingCard = true;

    const mockRule = new CashbackRule();
    mockRule.id = 'rule-promo';
    mockRule.channelId = 'ch-shopee';
    mockRule.campaignName = '蝦皮加碼活動';
    mockRule.rate = 5.0;
    mockRule.maxCashback = 300;
    mockRule.startDate = '2026-09-01';
    mockRule.endDate = '2026-09-30';

    const mockCard = new PaymentMethod();
    mockCard.id = 'card-taishin';
    mockCard.bankName = '台新銀行';
    mockCard.cardName = '黑狗卡';
    mockCard.billingStatementDay = 15;
    mockCard.defaultCashbackRate = 1.0;
    mockCard.rules = [mockRule];

    const mockChannel = new Channel();
    mockChannel.id = 'ch-shopee';
    mockChannel.name = '蝦皮購物';

    mockManager.findOne.mockImplementation(async (entityClass: any) => {
      if (entityClass === PaymentTool) return mockTool;
      if (entityClass === PaymentMethod) return mockCard;
      if (entityClass === Channel) return mockChannel;
      if (entityClass === CardCycleSummary) return null;
      if (entityClass === CardCycleRuleUsage) return null;
      return null;
    });

    const dto: CreateTransactionDto = {
      userId: 'user-1',
      paymentToolId: 'pt-linepay',
      paymentMethodId: 'card-taishin',
      channelId: 'ch-shopee',
      originalAmount: 1000,
      transactionDate: '2026-09-15',
      walletIds: ['w-personal', 'w-hk-trip'],
      note: '購買日本行李箱',
    };

    const result = await service.createTransaction(dto);

    expect(result.originalAmount).toBe(1000);
    expect(result.cashbackAmount).toBe(60);
    expect(result.netAmount).toBe(940);
    expect(result.appliedRuleId).toBe('rule-promo');
    expect(result.paymentSnapshot).toContain('LINE Pay');
    expect(result.paymentSnapshot).toContain('台新銀行');
    expect(result.channelSnapshot).toBe('蝦皮購物');

    expect(result.wallets.length).toBe(2);
    expect(result.wallets[0].walletId).toBe('w-personal');
    expect(result.wallets[0].isPrimary).toBe(true);
    expect(result.wallets[1].walletId).toBe('w-hk-trip');
    expect(result.wallets[1].isPrimary).toBe(false);
  });

  it('should NOT apply bonus cashback when transaction date is outside rule active period', async () => {
    const mockTool = new PaymentTool();
    mockTool.id = 'pt-linepay';
    mockTool.code = PaymentToolCode.LINE_PAY;
    mockTool.name = 'LINE Pay';
    mockTool.requiresFundingCard = true;

    const mockRule = new CashbackRule();
    mockRule.id = 'rule-expired';
    mockRule.channelId = 'ch-shopee';
    mockRule.campaignName = '8月限定活動';
    mockRule.rate = 5.0;
    mockRule.maxCashback = 300;
    mockRule.startDate = '2026-08-01';
    mockRule.endDate = '2026-08-31';

    const mockCard = new PaymentMethod();
    mockCard.id = 'card-taishin';
    mockCard.bankName = '台新銀行';
    mockCard.cardName = '黑狗卡';
    mockCard.billingStatementDay = 15;
    mockCard.defaultCashbackRate = 1.0;
    mockCard.rules = [mockRule];

    const mockChannel = new Channel();
    mockChannel.id = 'ch-shopee';
    mockChannel.name = '蝦皮購物';

    mockManager.findOne.mockImplementation(async (entityClass: any) => {
      if (entityClass === PaymentTool) return mockTool;
      if (entityClass === PaymentMethod) return mockCard;
      if (entityClass === Channel) return mockChannel;
      return null;
    });

    const dto: CreateTransactionDto = {
      userId: 'user-1',
      paymentToolId: 'pt-linepay',
      paymentMethodId: 'card-taishin',
      channelId: 'ch-shopee',
      originalAmount: 1000,
      transactionDate: '2026-09-02',
      walletIds: ['w-personal'],
    };

    const result = await service.createTransaction(dto);

    expect(result.cashbackAmount).toBe(10);
    expect(result.netAmount).toBe(990);
    expect(result.appliedRuleId).toBeFalsy();
  });
});
