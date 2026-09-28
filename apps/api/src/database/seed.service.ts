import { Injectable, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';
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
} from './entities/index.js';
import { WalletType, WalletRole, PaymentToolCode } from '@kiiro/shared';

@Injectable()
export class SeedService implements OnModuleInit {
  constructor(private readonly dataSource: DataSource) {}

  async onModuleInit() {
    await this.seed();
  }

  async seed() {
    // 1. 預設使用者
    const userRepo = this.dataSource.getRepository(User);
    let defaultUser = await userRepo.findOne({ where: { id: 'default-user' } });
    if (!defaultUser) {
      defaultUser = userRepo.create({
        id: 'default-user',
        firebaseUid: 'google-oauth-uid-123456',
        email: 'ming@kiiro.app',
        displayName: '小明',
      });
      await userRepo.save(defaultUser);
    }

    // 2. 預設帳本
    const walletRepo = this.dataSource.getRepository(Wallet);
    const memberRepo = this.dataSource.getRepository(WalletMember);
    const walletCount = await walletRepo.count();

    let personalWallet = await walletRepo.findOne({ where: { id: 'w-personal' } });
    let hkWallet = await walletRepo.findOne({ where: { id: 'w-hk' } });

    if (walletCount === 0 || !personalWallet || !hkWallet) {
      if (!personalWallet) {
        personalWallet = walletRepo.create({
          id: 'w-personal',
          name: '日常個人帳本',
          type: WalletType.PERSONAL,
          inviteCode: 'MY2026',
          ownerId: defaultUser.id,
        });
        await walletRepo.save(personalWallet);
        await memberRepo.save(
          memberRepo.create({ walletId: personalWallet.id, userId: defaultUser.id, role: WalletRole.OWNER }),
        );
      }

      if (!hkWallet) {
        hkWallet = walletRepo.create({
          id: 'w-hk',
          name: '香港旅行專案',
          type: WalletType.SHARED,
          inviteCode: 'HK2026',
          ownerId: defaultUser.id,
        });
        await walletRepo.save(hkWallet);
        await memberRepo.save(
          memberRepo.create({ walletId: hkWallet.id, userId: defaultUser.id, role: WalletRole.OWNER }),
        );
      }
    }

    // 3. 通用消費通路
    const channelRepo = this.dataSource.getRepository(Channel);
    const channelCount = await channelRepo.count();
    let chOnline = await channelRepo.findOne({ where: { id: 'ch-online' } });
    let chDelivery = await channelRepo.findOne({ where: { id: 'ch-delivery' } });

    if (channelCount === 0) {
      await channelRepo.save([
        channelRepo.create({ id: 'ch-store', code: 'store', name: '一般實體消費', icon: 'storefront', isSystem: true }),
        channelRepo.create({ id: 'ch-cvs', code: 'cvs', name: '超商便利商店', icon: 'local_convenience_store', isSystem: true }),
        channelRepo.create({ id: 'ch-delivery', code: 'delivery', name: '外送平台 (UberEats/Foodpanda)', icon: 'delivery_dining', isSystem: true }),
        channelRepo.create({ id: 'ch-online', code: 'online', name: '大型網購 (蝦皮/momo/PChome)', icon: 'shopping_cart', isSystem: true }),
        channelRepo.create({ id: 'ch-restaurant', code: 'restaurant', name: '餐廳餐飲', icon: 'restaurant', isSystem: true }),
        channelRepo.create({ id: 'ch-transport', code: 'transport', name: '交通出行 (高鐵/捷運/計程車)', icon: 'directions_subway', isSystem: true }),
      ]);
      chOnline = await channelRepo.findOne({ where: { id: 'ch-online' } });
      chDelivery = await channelRepo.findOne({ where: { id: 'ch-delivery' } });
    }

    // 4. 第一層支付工具
    const toolRepo = this.dataSource.getRepository(PaymentTool);
    let toolLinePay = await toolRepo.findOne({ where: { code: PaymentToolCode.LINE_PAY } });
    if (!toolLinePay) {
      await toolRepo.save([
        toolRepo.create({ code: PaymentToolCode.LINE_PAY, name: 'LINE Pay', requiresFundingCard: true }),
        toolRepo.create({ code: PaymentToolCode.JKOPAY, name: '街口支付', requiresFundingCard: true }),
        toolRepo.create({ code: PaymentToolCode.APPLE_PAY, name: 'Apple Pay', requiresFundingCard: true }),
        toolRepo.create({ code: PaymentToolCode.PHYSICAL_CARD, name: '實體信用卡', requiresFundingCard: true }),
        toolRepo.create({ code: PaymentToolCode.CASH, name: '現金', requiresFundingCard: false }),
      ]);
      toolLinePay = await toolRepo.findOne({ where: { code: PaymentToolCode.LINE_PAY } });
    }

    // 5. 第二層信用卡與加碼檔期規則
    const cardRepo = this.dataSource.getRepository(PaymentMethod);
    const ruleRepo = this.dataSource.getRepository(CashbackRule);

    let cardTaishin = await cardRepo.findOne({ where: { id: 'card-taishin' } });
    if (!cardTaishin) {
      cardTaishin = await cardRepo.save(
        cardRepo.create({
          id: 'card-taishin',
          userId: defaultUser.id,
          bankName: '台新銀行',
          cardName: '黑狗卡 (@GoGo)',
          billingStatementDay: 15,
          defaultCashbackRate: 0.5,
          cardLastFour: '8821',
        }),
      );
    }

    let cardCathay = await cardRepo.findOne({ where: { id: 'card-cathay' } });
    if (!cardCathay) {
      cardCathay = await cardRepo.save(
        cardRepo.create({
          id: 'card-cathay',
          userId: defaultUser.id,
          bankName: '國泰世華',
          cardName: 'CUBE卡',
          billingStatementDay: 20,
          defaultCashbackRate: 0.3,
          cardLastFour: '3410',
        }),
      );
    }

    // 檢查規則是否存在
    const ruleCount = await ruleRepo.count();
    if (ruleCount === 0) {
      if (cardTaishin && toolLinePay) {
        await ruleRepo.save(
          ruleRepo.create({
            id: 'rule-linepay-promo',
            paymentMethodId: cardTaishin.id,
            paymentToolId: toolLinePay.id,
            campaignName: '行動支付精選加碼 3.3%',
            rate: 3.3,
            maxCashback: 1000,
            startDate: '2026-01-01',
            endDate: '2026-12-31',
          }),
        );
      }

      if (cardCathay && chOnline) {
        await ruleRepo.save(
          ruleRepo.create({
            id: 'rule-cube-online',
            paymentMethodId: cardCathay.id,
            channelId: chOnline.id,
            campaignName: '樂饗購網購加碼 3.0%',
            rate: 3.0,
            maxCashback: 600,
            startDate: '2026-07-01',
            endDate: '2026-12-31',
          }),
        );
      }
    }

    // 6. 初始真實交易記錄 (包含多帳本歸屬與回饋計算)
    const txRepo = this.dataSource.getRepository(Transaction);
    const twRepo = this.dataSource.getRepository(TransactionWallet);
    const txCount = await txRepo.count();

    if (txCount === 0 && cardTaishin && toolLinePay && chOnline && personalWallet && hkWallet) {
      const tx1 = await txRepo.save(
        txRepo.create({
          id: 'tx-seed-1',
          userId: defaultUser.id,
          paymentToolId: toolLinePay.id,
          paymentMethodId: cardTaishin.id,
          channelId: chOnline.id,
          originalAmount: 2600,
          cashbackAmount: 98,
          netAmount: 2502,
          transactionDate: '2026-09-28',
          cycleKey: '2026-10-15',
          paymentSnapshot: 'LINE Pay (台新銀行黑狗卡 (@GoGo))',
          channelSnapshot: '大型網購 (蝦皮/momo/PChome)',
          note: '購入旅行相機配件',
        }),
      );

      await twRepo.save([
        twRepo.create({ transactionId: tx1.id, walletId: personalWallet.id, isPrimary: true }),
        twRepo.create({ transactionId: tx1.id, walletId: hkWallet.id, isPrimary: false }),
      ]);

      if (chDelivery) {
        const tx2 = await txRepo.save(
          txRepo.create({
            id: 'tx-seed-2',
            userId: defaultUser.id,
            paymentToolId: toolLinePay.id,
            paymentMethodId: cardTaishin.id,
            channelId: chDelivery.id,
            originalAmount: 450,
            cashbackAmount: 17,
            netAmount: 433,
            transactionDate: '2026-09-23',
            cycleKey: '2026-10-15',
            paymentSnapshot: 'LINE Pay (台新銀行黑狗卡 (@GoGo))',
            channelSnapshot: '外送平台 (UberEats/Foodpanda)',
            note: '晚餐外送',
          }),
        );
        await twRepo.save([
          twRepo.create({ transactionId: tx2.id, walletId: personalWallet.id, isPrimary: true }),
        ]);
      }
    }
  }
}
