import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TransactionsService, CreateTransactionDto } from '../../src/modules/transactions/transactions.service.js';
import {
  PaymentTool,
  PaymentMethod,
  Channel,
  CashbackRule,
  CardCycleSummary,
  CardCycleRuleUsage,
  Transaction,
  TransactionWallet,
} from '../../src/database/entities/index.js';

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
    mockTool.name = 'LINE Pay';
    mockTool.requiresPaymentMethod = true;

    const mockRule = new CashbackRule();
    mockRule.id = 'rule-promo';
    mockRule.channelId = 'ch-shopee';
    mockRule.name = '蝦皮加碼活動';
    mockRule.bonusRate = 5.0;
    mockRule.monthlyCap = 300;
    mockRule.startDate = '2026-09-01';
    mockRule.endDate = '2026-09-30';

    const mockCard = new PaymentMethod();
    mockCard.id = 'card-taishin';
    mockCard.bankName = '台新銀行';
    mockCard.cardName = '黑狗卡';
    mockCard.billingCycleDay = 15;
    mockCard.baseCashbackRate = 1.0;
    mockCard.rules = [mockRule];

    const mockChannel = new Channel();
    mockChannel.id = 'ch-shopee';
    mockChannel.name = '蝦皮購物';

    mockManager.findOne.mockImplementation(async (entityClass: any, options: any) => {
      if (entityClass === PaymentTool) return mockTool;
      if (entityClass === PaymentMethod) return mockCard;
      if (entityClass === Channel) return mockChannel;
      if (entityClass === CardCycleSummary) return null; // new cycle summary
      if (entityClass === CardCycleRuleUsage) return null; // 0 used cap
      return null;
    });

    const dto: CreateTransactionDto = {
      userId: 'user-1',
      paymentToolId: 'pt-linepay',
      paymentMethodId: 'card-taishin',
      channelId: 'ch-shopee',
      originalAmount: 1000,
      transactionDate: '2026-09-15', // 在 9/1 ~ 9/30 區間內
      walletIds: ['w-personal', 'w-hk-trip'],
      note: '購買日本行李箱',
    };

    const result = await service.createTransaction(dto);

    // 基礎 1% = 10, 加碼 5% = 50, 合計 60
    expect(result.originalAmount).toBe(1000);
    expect(result.cashbackAmount).toBe(60);
    expect(result.netAmount).toBe(940);
    expect(result.appliedRuleId).toBe('rule-promo');
    expect(result.paymentSnapshot).toContain('LINE Pay');
    expect(result.paymentSnapshot).toContain('台新銀行');
    expect(result.channelSnapshot).toBe('蝦皮購物');

    // 驗證多帳本指派
    expect(result.wallets.length).toBe(2);
    expect(result.wallets[0].walletId).toBe('w-personal');
    expect(result.wallets[0].isPrimary).toBe(true);
    expect(result.wallets[1].walletId).toBe('w-hk-trip');
    expect(result.wallets[1].isPrimary).toBe(false);
  });

  it('should NOT apply bonus cashback when transaction date is outside rule active period', async () => {
    const mockTool = new PaymentTool();
    mockTool.id = 'pt-linepay';
    mockTool.name = 'LINE Pay';
    mockTool.requiresPaymentMethod = true;

    const mockRule = new CashbackRule();
    mockRule.id = 'rule-expired';
    mockRule.channelId = 'ch-shopee';
    mockRule.name = '8月限定活動';
    mockRule.bonusRate = 5.0;
    mockRule.monthlyCap = 300;
    mockRule.startDate = '2026-08-01';
    mockRule.endDate = '2026-08-31'; // 已於 8/31 截止

    const mockCard = new PaymentMethod();
    mockCard.id = 'card-taishin';
    mockCard.bankName = '台新銀行';
    mockCard.cardName = '黑狗卡';
    mockCard.billingCycleDay = 15;
    mockCard.baseCashbackRate = 1.0;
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
      transactionDate: '2026-09-02', // 9月消費，已過活動期
      walletIds: ['w-personal'],
    };

    const result = await service.createTransaction(dto);

    // 僅有基礎 1% = 10，無加碼回饋
    expect(result.cashbackAmount).toBe(10);
    expect(result.netAmount).toBe(990);
    expect(result.appliedRuleId).toBeUndefined();
  });
});
