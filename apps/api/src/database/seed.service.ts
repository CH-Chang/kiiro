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

    // 6. 初始化台灣常見主流發卡商業銀行與信用卡機構（依主管機關與信用卡發卡行一覽）
    const bankRepo = this.dataSource.getRepository(Bank);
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
        logoUrl: `https://ec.tfmi.com.tw/Images/Bank/${b.code}.jpg`,
      };
      const exists = await bankRepo.findOne({ where: { code: b.code } });
      if (!exists) {
        await bankRepo.save(bankRepo.create(bankData));
      } else {
        Object.assign(exists, bankData);
        await bankRepo.save(exists);
      }
    }

    // 7. 初始化系統卡片庫 (Card Catalog) 與常態一般消費活動規則
    const cardRepo = this.dataSource.getRepository(PaymentMethod);
    const ruleRepo = this.dataSource.getRepository(CashbackRule);

    const catalogCardsSeed = [
      {
        bankCode: '013',
        bankName: '國泰世華',
        cardName: 'CUBE 卡',
        cardColor: 'from-emerald-900 to-teal-800',
        billingStatementDay: 15,
        baseRule: { name: '全通路常態一般消費回饋', bonusRate: 0.3, monthlyCap: null },
      },
      {
        bankCode: '808',
        bankName: '玉山銀行',
        cardName: 'Unicard',
        cardColor: 'from-teal-900 to-emerald-700',
        billingStatementDay: 10,
        baseRule: { name: '全通路常態一般消費回饋', bonusRate: 1.0, monthlyCap: null },
      },
      {
        bankCode: '812',
        bankName: '台新銀行',
        cardName: '@GoGo 悠遊御璽卡',
        cardColor: 'from-rose-900 to-rose-700',
        billingStatementDay: 7,
        baseRule: { name: '全通路常態一般消費回饋', bonusRate: 0.5, monthlyCap: null },
      },
      {
        bankCode: '012',
        bankName: '台北富邦',
        cardName: '富邦 J 卡',
        cardColor: 'from-sky-900 to-blue-700',
        billingStatementDay: 20,
        baseRule: { name: '全通路常態一般消費回饋', bonusRate: 1.0, monthlyCap: null },
      },
      {
        bankCode: '807',
        bankName: '永豐銀行',
        cardName: 'SPORT 卡',
        cardColor: 'from-amber-900 to-orange-700',
        billingStatementDay: 12,
        baseRule: { name: '全通路常態一般消費回饋', bonusRate: 1.0, monthlyCap: null },
      },
    ];

    for (const seed of catalogCardsSeed) {
      const bank = await bankRepo.findOne({ where: { code: seed.bankCode } });
      const existingCard = await cardRepo.findOne({
        where: { cardName: seed.cardName, isCatalog: true },
      });

      if (!existingCard) {
        const newCard = await cardRepo.save(
          cardRepo.create({
            bankId: bank?.id,
            bankName: seed.bankName,
            cardName: seed.cardName,
            cardColor: seed.cardColor,
            billingStatementDay: seed.billingStatementDay,
            isCatalog: true,
          }),
        );

        // 自動附帶一筆常態一般消費基礎活動規則
        await ruleRepo.save(
          ruleRepo.create({
            paymentMethodId: newCard.id,
            campaignName: seed.baseRule.name,
            rate: seed.baseRule.bonusRate,
            maxCashback: seed.baseRule.monthlyCap ?? undefined,
            startDate: '2026-01-01',
            endDate: '2029-12-31',
          }),
        );
      }
    }
  }
}

