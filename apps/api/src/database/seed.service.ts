import { Injectable, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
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
  ChannelCategory,
  Bank,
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

    // 3. 通用消費通路：不預先塞入任何通路，保持乾淨環境供使用者自訂管理
    // (已依使用者要求移除預設通路資料)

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

    // 5. 初始化 7 大生活消費類別 (若不存在則建立)
    const categoryRepo = this.dataSource.getRepository(ChannelCategory);
    const defaultCategories = [
      { code: 'DINING', name: '餐飲美食', description: '咖啡、餐廳、手搖、外送平台', icon: 'utensils', color: 'amber', isSystem: true },
      { code: 'SHOPPING', name: '購物百貨', description: '超商、量販、大型網購、服飾穿搭', icon: 'shopping-bag', color: 'indigo', isSystem: true },
      { code: 'TRANSPORT', name: '交通出行', description: '捷運高鐵、計程乘車、機票旅遊、加油能源', icon: 'train', color: 'sky', isSystem: true },
      { code: 'ENTERTAINMENT', name: '休閒娛樂', description: '影音劇院、串流平台、書店文教', icon: 'film', color: 'purple', isSystem: true },
      { code: 'DIGITAL', name: '數位生活', description: '3C科技、電信資費、軟體服務', icon: 'smartphone', color: 'blue', isSystem: true },
      { code: 'HEALTH', name: '美妝保健', description: '藥妝門市、個人護理、健身醫療', icon: 'heart-pulse', color: 'rose', isSystem: true },
      { code: 'GENERAL', name: '日常綜合', description: '生活雜支、專屬標籤、其他消費', icon: 'tag', color: 'stone', isSystem: true },
    ];

    for (const cat of defaultCategories) {
      const exists = await categoryRepo.findOne({ where: { code: cat.code } });
      if (!exists) {
        await categoryRepo.save(categoryRepo.create(cat));
      }
    }

    // 6. 初始化台灣發卡商業銀行機構（以 tw-card-catalog/banks.json 為唯一準據）
    const bankRepo = this.dataSource.getRepository(Bank);
    
    const findCatalogFile = (fileName: string): string | null => {
      const candidates = [
        path.resolve(process.cwd(), 'src/database/data/tw-card-catalog', fileName),
        path.resolve(process.cwd(), 'apps/api/src/database/data/tw-card-catalog', fileName),
        path.resolve(__dirname, 'data/tw-card-catalog', fileName),
        path.resolve(__dirname, '../src/database/data/tw-card-catalog', fileName),
      ];
      for (const p of candidates) {
        if (fs.existsSync(p)) return p;
      }
      return null;
    };

    let catalogBanks: any[] = [];
    const localBanksPath = findCatalogFile('banks.json');
    if (localBanksPath && fs.existsSync(localBanksPath)) {
      catalogBanks = JSON.parse(fs.readFileSync(localBanksPath, 'utf-8'));
    } else {
      try {
        const res = await fetch('https://tw-card-catalog.gnehs.net/data/v1/banks.json');
        if (res.ok) catalogBanks = await res.json();
      } catch {}
    }

    for (const b of catalogBanks) {
      if (!b.code) continue;
      const bankData = {
        code: b.code,
        name: b.name,
        shortName: b.shortName || b.name,
        color: 'stone',
        logoUrl: b.logoUrl ? `https://tw-card-catalog.gnehs.net${b.logoUrl}` : `/bank-logos/${b.code}.jpg`,
        isSystem: true,
      };
      const exists = await bankRepo.findOne({ where: { code: b.code } });
      if (!exists) {
        await bankRepo.save(bankRepo.create(bankData));
      } else {
        Object.assign(exists, bankData);
        await bankRepo.save(exists);
      }
    }

    const allBanks = await bankRepo.find();
    const bankCodeMap = new Map(allBanks.map((b) => [b.code, b]));

    // 7. 初始化系統卡片庫 (以 tw-card-catalog/cards-expanded.json 為唯一準據，不預設任何活動規則)
    const cardRepo = this.dataSource.getRepository(PaymentMethod);

    // 清理先前批次塞入的「全通路常態一般消費回饋」預設規則，回歸「有手動設定才有活動」原則
    await this.dataSource.query(
      `DELETE FROM cashback_rules WHERE campaignName = '全通路常態一般消費回饋' AND paymentMethodId IN (SELECT id FROM payment_methods WHERE isCatalog = 1)`
    );

    let catalogCardsData: any[] = [];
    const localCardsPath = findCatalogFile('cards-expanded.json');
    if (localCardsPath && fs.existsSync(localCardsPath)) {
      catalogCardsData = JSON.parse(fs.readFileSync(localCardsPath, 'utf-8'));
    } else {
      try {
        const res = await fetch('https://tw-card-catalog.gnehs.net/data/v1/cards-expanded.json');
        if (res.ok) catalogCardsData = await res.json();
      } catch {}
    }

    const existingCatalogCards = await cardRepo.find({ where: { isCatalog: true } });
    const existingCardsMap = new Map(existingCatalogCards.map((c) => [c.cardName, c]));

    const cardsToInsert: PaymentMethod[] = [];
    const cardsToUpdate: PaymentMethod[] = [];

    for (const card of catalogCardsData) {
      const bCode = card.bank?.code || card.bankId;
      const bank = bankCodeMap.get(bCode);
      const bankName = bank ? (bank.shortName || bank.name) : (card.bank?.shortName || card.bank?.name || '未知銀行');
      const cardName = (card.name || '').trim();
      if (!cardName) continue;

      const imageUrl = card.faceUrl ? `https://tw-card-catalog.gnehs.net${card.faceUrl}` : undefined;
      const isDiscontinued = card.status === 'discontinued' || card.status === 'inactive' || card.isActive === false;

      const existing = existingCardsMap.get(cardName);
      if (existing) {
        let changed = false;
        if (imageUrl && existing.imageUrl !== imageUrl) {
          existing.imageUrl = imageUrl;
          changed = true;
        }
        if (existing.isDiscontinued !== isDiscontinued) {
          existing.isDiscontinued = isDiscontinued;
          changed = true;
        }
        if (bank && existing.bankId !== bank.id) {
          existing.bankId = bank.id;
          changed = true;
        }
        if (changed) {
          cardsToUpdate.push(existing);
        }
      } else {
        const newCard = cardRepo.create({
          bankId: bank?.id,
          bankName,
          cardName,
          imageUrl,
          isDiscontinued: Boolean(isDiscontinued),
          cardColor: 'from-stone-900 to-stone-700',
          billingStatementDay: 10,
          defaultCashbackRate: 0,
          isCatalog: true,
        });
        cardsToInsert.push(newCard);
      }
    }

    if (cardsToUpdate.length > 0) {
      await cardRepo.save(cardsToUpdate, { chunk: 100 });
    }

    if (cardsToInsert.length > 0) {
      await cardRepo.save(cardsToInsert, { chunk: 100 });
    }
  }
}

