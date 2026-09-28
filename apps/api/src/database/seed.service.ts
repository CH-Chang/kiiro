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

    // 2. 預設帳本 (僅保留一個全新的初始日常個人帳本)
    const walletRepo = this.dataSource.getRepository(Wallet);
    const memberRepo = this.dataSource.getRepository(WalletMember);

    let personalWallet = await walletRepo.findOne({ where: { id: 'w-personal' } });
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

    // 3. 通用消費通路 (系統基礎通路分類)
    const channelRepo = this.dataSource.getRepository(Channel);
    const channelCount = await channelRepo.count();

    if (channelCount === 0) {
      await channelRepo.save([
        channelRepo.create({ id: 'ch-store', code: 'store', name: '一般實體消費', icon: 'storefront', isSystem: true }),
        channelRepo.create({ id: 'ch-cvs', code: 'cvs', name: '超商便利商店', icon: 'local_convenience_store', isSystem: true }),
        channelRepo.create({ id: 'ch-delivery', code: 'delivery', name: '外送平台 (UberEats/Foodpanda)', icon: 'delivery_dining', isSystem: true }),
        channelRepo.create({ id: 'ch-online', code: 'online', name: '大型網購 (蝦皮/momo/PChome)', icon: 'shopping_cart', isSystem: true }),
        channelRepo.create({ id: 'ch-restaurant', code: 'restaurant', name: '餐廳餐飲', icon: 'restaurant', isSystem: true }),
        channelRepo.create({ id: 'ch-transport', code: 'transport', name: '交通出行 (高鐵/捷運/計程車)', icon: 'directions_subway', isSystem: true }),
      ]);
    }

    // 4. 第一層支付工具 (系統支援之基礎 Gateway)
    const toolRepo = this.dataSource.getRepository(PaymentTool);
    const toolCount = await toolRepo.count();
    if (toolCount === 0) {
      await toolRepo.save([
        toolRepo.create({ code: PaymentToolCode.LINE_PAY, name: 'LINE Pay', requiresFundingCard: true }),
        toolRepo.create({ code: PaymentToolCode.JKOPAY, name: '街口支付', requiresFundingCard: true }),
        toolRepo.create({ code: PaymentToolCode.APPLE_PAY, name: 'Apple Pay', requiresFundingCard: true }),
        toolRepo.create({ code: PaymentToolCode.PHYSICAL_CARD, name: '實體信用卡', requiresFundingCard: true }),
        toolRepo.create({ code: PaymentToolCode.CASH, name: '現金', requiresFundingCard: false }),
      ]);
    }

    // 不預先塞入任何信用卡、檔期活動或交易記錄，提供完全乾淨的環境供使用者親自測試與體驗
  }
}

