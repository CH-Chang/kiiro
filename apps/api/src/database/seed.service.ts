import { Injectable, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';
import fs from 'fs';
import path from 'path';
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

    // 6. 初始化台灣常見主流發卡商業銀行與信用卡機構（整合官方與 TW Card Catalog）
    const bankRepo = this.dataSource.getRepository(Bank);
    
    let catalogBanks: any[] = [];
    try {
      const res = await fetch('https://tw-card-catalog.gnehs.net/data/v1/banks.json', {
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        catalogBanks = await res.json();
      }
    } catch {
      // 離線回退
      try {
        const localBanksPath = path.resolve(process.cwd(), 'src/database/data/tw-card-catalog/banks.json');
        if (fs.existsSync(localBanksPath)) {
          catalogBanks = JSON.parse(fs.readFileSync(localBanksPath, 'utf-8'));
        }
      } catch {}
    }

    const defaultBanks = [
      { code: '004', name: '臺灣銀行', shortName: '臺灣銀行', color: 'stone', isSystem: true },
      { code: '005', name: '臺灣土地銀行', shortName: '土地銀行', color: 'emerald', isSystem: true },
      { code: '006', name: '合作金庫商業銀行', shortName: '合作金庫', color: 'emerald', isSystem: true },
      { code: '007', name: '第一商業銀行', shortName: '第一銀行', color: 'emerald', isSystem: true },
      { code: '008', name: '華南商業銀行', shortName: '華南銀行', color: 'rose', isSystem: true },
      { code: '009', name: '彰化商業銀行', shortName: '彰化銀行', color: 'blue', isSystem: true },
      { code: '011', name: '上海商業儲蓄銀行', shortName: '上海商銀', color: 'rose', isSystem: true },
      { code: '012', name: '台北富邦商業銀行', shortName: '台北富邦', color: 'sky', isSystem: true },
      { code: '013', name: '國泰世華商業銀行', shortName: '國泰世華', color: 'emerald', isSystem: true },
      { code: '016', name: '高雄銀行', shortName: '高雄銀行', color: 'emerald', isSystem: true },
      { code: '017', name: '兆豐國際商業銀行', shortName: '兆豐銀行', color: 'rose', isSystem: true },
      { code: '021', name: '渣打國際商業銀行', shortName: '渣打銀行', color: 'blue', isSystem: true },
      { code: '050', name: '臺灣中小企業銀行', shortName: '臺灣企銀', color: 'amber', isSystem: true },
      { code: '053', name: '台中商業銀行', shortName: '台中銀行', color: 'rose', isSystem: true },
      { code: '081', name: '滙豐（台灣）商業銀行', shortName: '滙豐銀行', color: 'rose', isSystem: true },
      { code: '083', name: '渣打商業銀行', shortName: '渣打銀行', color: 'blue', isSystem: true },
      { code: '102', name: '華泰商業銀行', shortName: '華泰銀行', color: 'rose', isSystem: true },
      { code: '103', name: '臺灣新光商業銀行', shortName: '新光銀行', color: 'rose', isSystem: true },
      { code: '108', name: '陽信商業銀行', shortName: '陽信銀行', color: 'emerald', isSystem: true },
      { code: '147', name: '三信商業銀行', shortName: '三信商銀', color: 'blue', isSystem: true },
      { code: '803', name: '聯邦商業銀行', shortName: '聯邦銀行', color: 'blue', isSystem: true },
      { code: '805', name: '遠東國際商業銀行', shortName: '遠東商銀', color: 'rose', isSystem: true },
      { code: '806', name: '元大商業銀行', shortName: '元大銀行', color: 'amber', isSystem: true },
      { code: '807', name: '永豐商業銀行', shortName: '永豐銀行', color: 'amber', isSystem: true },
      { code: '808', name: '玉山商業銀行', shortName: '玉山銀行', color: 'emerald', isSystem: true },
      { code: '809', name: '凱基商業銀行 (原萬泰)', shortName: '凱基銀行', color: 'rose', isSystem: true },
      { code: '810', name: '星展（台灣）商業銀行', shortName: '星展銀行', color: 'rose', isSystem: true },
      { code: '812', name: '台新國際商業銀行', shortName: '台新銀行', color: 'rose', isSystem: true },
      { code: '814', name: '大眾商業銀行', shortName: '大眾銀行', color: 'purple', isSystem: true },
      { code: '815', name: '日盛國際商業銀行', shortName: '日盛銀行', color: 'amber', isSystem: true },
      { code: '816', name: '安泰商業銀行', shortName: '安泰銀行', color: 'blue', isSystem: true },
      { code: '822', name: '中國信託商業銀行', shortName: '中國信託', color: 'emerald', isSystem: true },
      { code: '960', name: '台灣樂天信用卡', shortName: '樂天信用卡', color: 'rose', isSystem: true },
      { code: '978', name: '永旺信用卡', shortName: '永旺信用卡', color: 'purple', isSystem: true },
    ];

    for (const b of defaultBanks) {
      const bankData = {
        ...b,
        logoUrl: `/bank-logos/${b.code}.jpg`,
      };
      const exists = await bankRepo.findOne({ where: { code: b.code } });
      if (!exists) {
        await bankRepo.save(bankRepo.create(bankData));
      } else {
        Object.assign(exists, bankData);
        await bankRepo.save(exists);
      }
    }

    // 補充 TW Card Catalog 的銀行資料
    for (const cb of catalogBanks) {
      if (!cb.code) continue;
      const exists = await bankRepo.findOne({ where: { code: cb.code } });
      if (!exists) {
        await bankRepo.save(
          bankRepo.create({
            code: cb.code,
            name: cb.name,
            shortName: cb.shortName || cb.name,
            color: 'stone',
            logoUrl: `/bank-logos/${cb.code}.jpg`,
            isSystem: true,
          }),
        );
      }
    }

    const allBanks = await bankRepo.find();
    const bankCodeMap = new Map(allBanks.map((b) => [b.code, b]));

    // 7. 初始化系統卡片庫 (Card Catalog)
    const cardRepo = this.dataSource.getRepository(PaymentMethod);
    const ruleRepo = this.dataSource.getRepository(CashbackRule);

    let catalogCardsData: any[] = [];
    try {
      const res = await fetch('https://tw-card-catalog.gnehs.net/data/v1/cards-expanded.json', {
        signal: AbortSignal.timeout(10000),
      });
      if (res.ok) {
        catalogCardsData = await res.json();
      }
    } catch {
      // 離線回退
      try {
        const localCardsPath = path.resolve(process.cwd(), 'src/database/data/tw-card-catalog/cards-expanded.json');
        if (fs.existsSync(localCardsPath)) {
          catalogCardsData = JSON.parse(fs.readFileSync(localCardsPath, 'utf-8'));
        }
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
          defaultCashbackRate: 1.0,
          isCatalog: true,
        });
        cardsToInsert.push(newCard);
      }
    }

    if (cardsToUpdate.length > 0) {
      await cardRepo.save(cardsToUpdate, { chunk: 100 });
    }

    if (cardsToInsert.length > 0) {
      const savedCards = await cardRepo.save(cardsToInsert, { chunk: 100 });
      // 為所有全新卡片自動生成一筆基礎常態一般消費回饋活動規則
      const rulesToInsert = savedCards.map((c) =>
        ruleRepo.create({
          paymentMethodId: c.id,
          campaignName: '全通路常態一般消費回饋',
          rate: 1.0,
          startDate: '2026-01-01',
          endDate: '2029-12-31',
        }),
      );
      await ruleRepo.save(rulesToInsert, { chunk: 100 });
    }
  }
}

