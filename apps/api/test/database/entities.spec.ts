import { describe, it, expect } from 'vitest';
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
} from '../../src/database/entities/index.js';
import { WalletType, WalletRole, PaymentToolCode } from '@kiiro/shared';

describe('TypeORM Entities Definition', () => {
  it('should instantiate User and assign properties correctly', () => {
    const user = new User();
    user.id = 'u-1';
    user.firebaseUid = 'fb-uid-1';
    user.email = 'test@example.com';
    user.displayName = '小明';

    expect(user.id).toBe('u-1');
    expect(user.displayName).toBe('小明');
  });

  it('should instantiate Wallet and WalletMember correctly', () => {
    const wallet = new Wallet();
    wallet.id = 'w-1';
    wallet.name = '香港旅遊';
    wallet.type = WalletType.SHARED;
    wallet.inviteCode = 'HK2026';
    wallet.ownerId = 'u-1';

    const member = new WalletMember();
    member.id = 'wm-1';
    member.walletId = wallet.id;
    member.userId = 'u-1';
    member.role = WalletRole.OWNER;

    expect(wallet.name).toBe('香港旅遊');
    expect(wallet.inviteCode).toBe('HK2026');
    expect(member.role).toBe(WalletRole.OWNER);
  });

  it('should instantiate PaymentTool, PaymentMethod and CashbackRule correctly', () => {
    const tool = new PaymentTool();
    tool.id = 'pt-1';
    tool.code = PaymentToolCode.LINE_PAY;
    tool.name = 'LINE Pay';
    tool.requiresFundingCard = true;

    const method = new PaymentMethod();
    method.id = 'pm-1';
    method.bankName = '台新銀行';
    method.cardName = '黑狗卡 (@GoGo)';
    method.billingStatementDay = 15;
    method.defaultCashbackRate = 0.5;

    const rule = new CashbackRule();
    rule.id = 'cr-1';
    rule.paymentMethodId = method.id;
    rule.campaignName = '指定行動支付加碼';
    rule.rate = 3.3;
    rule.maxCashback = 1000;
    rule.startDate = '2026-01-01';
    rule.endDate = '2026-12-31';

    expect(tool.requiresFundingCard).toBe(true);
    expect(method.bankName).toBe('台新銀行');
    expect(rule.rate).toBe(3.3);
    expect(rule.startDate).toBe('2026-01-01');
    expect(rule.endDate).toBe('2026-12-31');
  });

  it('should instantiate Transaction with multiple wallets and cycle tracking', () => {
    const tx = new Transaction();
    tx.id = 'tx-1';
    tx.userId = 'u-1';
    tx.originalAmount = 1000;
    tx.cashbackAmount = 38;
    tx.netAmount = 962;
    tx.cycleKey = '2026-09';
    tx.paymentSnapshot = 'LINE Pay (台新黑狗卡)';
    tx.channelSnapshot = '蝦皮購物';

    const tw1 = new TransactionWallet();
    tw1.id = 'tw-1';
    tw1.transactionId = tx.id;
    tw1.walletId = 'w-personal';
    tw1.isPrimary = true;

    const tw2 = new TransactionWallet();
    tw2.id = 'tw-2';
    tw2.transactionId = tx.id;
    tw2.walletId = 'w-hk';
    tw2.isPrimary = false;

    tx.wallets = [tw1, tw2];

    expect(tx.netAmount).toBe(962);
    expect(tx.wallets.length).toBe(2);
    expect(tx.wallets[0].isPrimary).toBe(true);
    expect(tx.wallets[1].isPrimary).toBe(false);
  });

  it('should instantiate CardCycleSummary and CardCycleRuleUsage correctly', () => {
    const summary = new CardCycleSummary();
    summary.id = 'ccs-1';
    summary.paymentMethodId = 'pm-1';
    summary.cycleKey = '2026-09';
    summary.totalSpent = 5000;
    summary.totalCashback = 190;

    const usage = new CardCycleRuleUsage();
    usage.id = 'ccru-1';
    usage.cardCycleSummaryId = summary.id;
    usage.cashbackRuleId = 'cr-1';
    usage.usedCap = 165;

    summary.ruleUsages = [usage];

    expect(summary.totalSpent).toBe(5000);
    expect(summary.ruleUsages[0].usedCap).toBe(165);
  });
});
