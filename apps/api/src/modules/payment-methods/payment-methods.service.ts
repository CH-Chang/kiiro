import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  PaymentTool,
  PaymentMethod,
  CashbackRule,
  CardCycleSummary,
  Bank,
} from '../../database/entities/index.js';
import {
  encryptSensitiveData,
  decryptSensitiveData,
} from '../../common/crypto.util.js';

@Injectable()
export class PaymentMethodsService {
  constructor(
    @InjectRepository(PaymentTool)
    private readonly toolRepo: Repository<PaymentTool>,
    @InjectRepository(PaymentMethod)
    private readonly cardRepo: Repository<PaymentMethod>,
    @InjectRepository(CashbackRule)
    private readonly ruleRepo: Repository<CashbackRule>,
    @InjectRepository(CardCycleSummary)
    private readonly summaryRepo: Repository<CardCycleSummary>,
    @InjectRepository(Bank)
    private readonly bankRepo: Repository<Bank>,
  ) {}

  // 取得支援的支付 Gateway 工具
  async getTools(): Promise<PaymentTool[]> {
    return this.toolRepo.find();
  }

  // 取得所有支援的商業銀行清單 (預塞資料)
  async getBanks(): Promise<Bank[]> {
    return this.bankRepo.find({
      order: {
        code: 'ASC',
      },
    });
  }

  // 輔助將資料庫實體的敏感欄位解密
  private sanitizeCard(card: PaymentMethod) {
    const rawLast4 = decryptSensitiveData(card.cardLastFour);
    const rawExpiry = decryptSensitiveData(card.expiryDate);

    return {
      ...card,
      billingCycleDay: Number(card.billingStatementDay || 10),
      baseCashbackRate: Number(card.defaultCashbackRate || 0.5),
      // 解密後的明文末四碼 (供編輯用)
      cardLastFour: rawLast4 || '',
      // 供卡面顯示之遮罩格式 (•••• 3410)
      maskedLastFour: rawLast4 ? `•••• ${rawLast4}` : '•••• ••••',
      // 解密後的到期日 (MM/YY)
      expiryDate: rawExpiry || '',
      cardColor: card.cardColor || 'from-stone-900 to-stone-700',
      imageUrl: card.imageUrl || '',
      isCatalog: Boolean(card.isCatalog),
      isDiscontinued: Boolean(card.isDiscontinued),
      catalogCardId: card.catalogCardId || null,
    };
  }

  // ===== 系統卡片資料庫 (Card Catalog) =====

  // 取得系統收錄的卡片產品清單
  async getCatalog(): Promise<any[]> {
    const cards = await this.cardRepo.find({
      where: { isCatalog: true },
      relations: ['bank', 'rules', 'rules.channel', 'rules.paymentTool'],
      order: { bankName: 'ASC', cardName: 'ASC' },
    });
    return cards.map((c) => this.sanitizeCard(c));
  }

  // 新增收錄至卡片庫 (可自訂卡面圖片上傳/網址，自動生成常態基礎活動規則)
  async createCatalogCard(dto: {
    bankId?: string;
    bankName: string;
    cardName: string;
    billingCycleDay?: number;
    billingStatementDay?: number;
    baseCashbackRate?: number;
    defaultCashbackRate?: number;
    cardColor?: string;
    imageUrl?: string;
  }) {
    let bankId = dto.bankId;
    if (!bankId && dto.bankName) {
      const foundBank = await this.bankRepo.findOne({
        where: [{ name: dto.bankName }, { shortName: dto.bankName }],
      });
      if (foundBank) bankId = foundBank.id;
    }

    const card = this.cardRepo.create({
      bankId,
      bankName: dto.bankName.trim(),
      cardName: dto.cardName.trim(),
      isCatalog: true,
      imageUrl: dto.imageUrl?.trim() || null,
      cardColor: dto.cardColor || 'from-stone-900 to-stone-700',
      billingStatementDay: Number(dto.billingStatementDay || dto.billingCycleDay || 10),
      defaultCashbackRate: Number(dto.defaultCashbackRate ?? dto.baseCashbackRate ?? 1.0),
    });

    const saved = await this.cardRepo.save(card);

    // 自動為新卡片生成一筆「全通路常態一般消費回饋」活動規則
    const baseRate = Number(dto.defaultCashbackRate ?? dto.baseCashbackRate ?? 1.0);
    await this.ruleRepo.save(
      this.ruleRepo.create({
        paymentMethodId: saved.id,
        campaignName: '全通路常態一般消費回饋',
        rate: baseRate,
        startDate: '2026-01-01',
        endDate: '2029-12-31',
      }),
    );

    return this.getCard(saved.id);
  }

  // 取得使用者持有的信用卡列表 (若自身無專屬規則，則自動繼承卡片庫規則)
  async getUserCards(userId: string) {
    const cards = await this.cardRepo.find({
      where: { userId, isCatalog: false },
      relations: ['bank', 'rules', 'rules.channel', 'rules.paymentTool'],
      order: { bankName: 'ASC', cardName: 'ASC' },
    });

    const result = [];
    for (const card of cards) {
      const sanitized = this.sanitizeCard(card);
      // 若該持卡尚未自訂規則且關聯了卡片庫，載入卡片庫的檔期規則
      if ((!sanitized.rules || sanitized.rules.length === 0) && sanitized.catalogCardId) {
        const catalogCard = await this.cardRepo.findOne({
          where: { id: sanitized.catalogCardId },
          relations: ['rules', 'rules.channel', 'rules.paymentTool'],
        });
        if (catalogCard && catalogCard.rules) {
          sanitized.rules = catalogCard.rules;
        }
      }
      result.push(sanitized);
    }
    return result;
  }

  // 取得單張信用卡詳情 (包含規格屬性與個人加密資料)
  async getCard(id: string) {
    const card = await this.cardRepo.findOne({
      where: { id },
      relations: ['bank', 'rules', 'rules.channel', 'rules.paymentTool'],
    });
    if (!card) {
      throw new NotFoundException('找不到指定信用卡');
    }
    const sanitized = this.sanitizeCard(card);
    if ((!sanitized.rules || sanitized.rules.length === 0) && sanitized.catalogCardId) {
      const catalogCard = await this.cardRepo.findOne({
        where: { id: sanitized.catalogCardId },
        relations: ['rules', 'rules.channel', 'rules.paymentTool'],
      });
      if (catalogCard && catalogCard.rules) {
        sanitized.rules = catalogCard.rules;
      }
    }
    return sanitized;
  }

  // 新增使用者持卡 (可關聯 catalogCardId 或獨立新增)
  async createCard(
    userId: string,
    dto: {
      catalogCardId?: string;
      bankId?: string;
      bankName?: string;
      cardName?: string;
      billingCycleDay?: number;
      billingStatementDay?: number;
      baseCashbackRate?: number;
      defaultCashbackRate?: number;
      last4Digits?: string;
      cardLastFour?: string;
      expiryDate?: string;
      cardColor?: string;
      imageUrl?: string;
      note?: string;
    },
  ) {
    let { bankId, bankName, cardName, cardColor, imageUrl, billingStatementDay, defaultCashbackRate } = dto as any;

    // 若使用者是從卡片庫挑選加入持卡
    if (dto.catalogCardId) {
      const catalogCard = await this.cardRepo.findOne({
        where: { id: dto.catalogCardId, isCatalog: true },
        relations: ['bank'],
      });
      if (catalogCard) {
        bankId = bankId || catalogCard.bankId;
        bankName = bankName || catalogCard.bankName;
        cardName = cardName || catalogCard.cardName;
        cardColor = cardColor || catalogCard.cardColor;
        imageUrl = imageUrl || catalogCard.imageUrl;
        billingStatementDay = billingStatementDay || catalogCard.billingStatementDay;
        defaultCashbackRate = defaultCashbackRate ?? catalogCard.defaultCashbackRate;
      }
    }

    // 敏感資料加密儲存 (AES-256)
    const rawLast4 = (dto.cardLastFour || dto.last4Digits || '').trim();
    const rawExpiry = (dto.expiryDate || '').trim();

    const encryptedLastFour = rawLast4 ? encryptSensitiveData(rawLast4) : null;
    const encryptedExpiry = rawExpiry ? encryptSensitiveData(rawExpiry) : null;

    if (!bankId && bankName) {
      const foundBank = await this.bankRepo.findOne({
        where: [{ name: bankName }, { shortName: bankName }],
      });
      if (foundBank) bankId = foundBank.id;
    }

    const card = this.cardRepo.create({
      userId,
      isCatalog: false,
      catalogCardId: dto.catalogCardId || null,
      bankId,
      bankName: (bankName || '合作銀行').trim(),
      cardName: (cardName || '信用卡').trim(),
      imageUrl: imageUrl || null,
      cardLastFour: encryptedLastFour as any,
      expiryDate: encryptedExpiry as any,
      cardColor: cardColor || 'from-stone-900 to-stone-700',
      note: dto.note?.trim(),
      billingStatementDay: Number(
        dto.billingStatementDay || dto.billingCycleDay || billingStatementDay || 10,
      ),
      defaultCashbackRate: Number(
        dto.defaultCashbackRate ?? dto.baseCashbackRate ?? defaultCashbackRate ?? 0.5,
      ),
    });

    const saved = await this.cardRepo.save(card);
    return this.getCard(saved.id);
  }

  // 更新信用卡屬性或使用者實例資訊
  async updateCard(
    id: string,
    dto: {
      bankId?: string;
      bankName?: string;
      cardName?: string;
      billingCycleDay?: number;
      billingStatementDay?: number;
      baseCashbackRate?: number;
      defaultCashbackRate?: number;
      last4Digits?: string;
      cardLastFour?: string;
      expiryDate?: string;
      cardColor?: string;
      imageUrl?: string;
      isDiscontinued?: boolean;
      note?: string;
    },
  ) {
    const card = await this.cardRepo.findOne({ where: { id } });
    if (!card) {
      throw new NotFoundException('找不到此信用卡');
    }

    if (dto.bankName !== undefined) card.bankName = dto.bankName.trim();
    if (dto.bankId !== undefined) card.bankId = dto.bankId;
    if (dto.cardName !== undefined) card.cardName = dto.cardName.trim();
    if (dto.billingStatementDay !== undefined || dto.billingCycleDay !== undefined) {
      card.billingStatementDay = Number(
        dto.billingStatementDay || dto.billingCycleDay,
      );
    }
    if (dto.defaultCashbackRate !== undefined || dto.baseCashbackRate !== undefined) {
      card.defaultCashbackRate = Number(
        dto.defaultCashbackRate ?? dto.baseCashbackRate,
      );
    }
    if (dto.cardColor !== undefined) card.cardColor = dto.cardColor;
    if (dto.imageUrl !== undefined) {
      card.imageUrl = dto.imageUrl ? dto.imageUrl.trim() : null;
    }
    if (dto.isDiscontinued !== undefined) {
      card.isDiscontinued = Boolean(dto.isDiscontinued);
    }
    if (dto.note !== undefined) card.note = dto.note?.trim();

    // 敏感資料更新時加密
    if (dto.cardLastFour !== undefined || dto.last4Digits !== undefined) {
      const last4 = (dto.cardLastFour || dto.last4Digits || '').trim();
      card.cardLastFour = last4 ? (encryptSensitiveData(last4) as any) : null;
    }
    if (dto.expiryDate !== undefined) {
      const exp = dto.expiryDate.trim();
      card.expiryDate = exp ? (encryptSensitiveData(exp) as any) : null;
    }

    await this.cardRepo.save(card);
    return this.getCard(id);
  }

  // 刪除信用卡 (若刪除系統卡片庫之卡面，對應連結之使用者持卡亦一併清除；若僅標記下市則持卡不刪除)
  async deleteCard(id: string): Promise<{ success: boolean }> {
    const card = await this.cardRepo.findOne({ where: { id } });
    if (!card) {
      throw new NotFoundException('找不到此信用卡');
    }

    if (card.isCatalog) {
      // 依規範：刪除系統卡面時，對應連結之個人持卡要連帶刪除
      const linkedHoldings = await this.cardRepo.find({
        where: { catalogCardId: id },
      });
      for (const holding of linkedHoldings) {
        await this.ruleRepo.delete({ paymentMethodId: holding.id });
        await this.cardRepo.remove(holding);
      }
    }

    // 刪除此卡關聯活動
    await this.ruleRepo.delete({ paymentMethodId: id });
    await this.cardRepo.remove(card);
    return { success: true };
  }

  // ===== 加碼活動規則 (CashbackRule CRUD) =====

  // 新增活動規則
  async addRule(
    paymentMethodId: string,
    dto: {
      name?: string;
      campaignName?: string;
      rate?: number;
      bonusRate?: number;
      monthlyCap?: number;
      maxCashback?: number;
      channelId?: string;
      paymentToolId?: string;
      startDate?: string;
      endDate?: string;
    },
  ): Promise<CashbackRule> {
    const card = await this.cardRepo.findOne({ where: { id: paymentMethodId } });
    if (!card) {
      throw new NotFoundException('找不到指定信用卡');
    }

    const campaignName = (dto.campaignName || dto.name || '').trim();
    if (!campaignName) {
      throw new BadRequestException('活動名稱不可為空');
    }

    const rule = this.ruleRepo.create({
      paymentMethodId,
      campaignName,
      rate: Number(dto.rate ?? dto.bonusRate ?? 0),
      maxCashback:
        dto.maxCashback !== undefined
          ? Number(dto.maxCashback)
          : dto.monthlyCap !== undefined
          ? Number(dto.monthlyCap)
          : undefined,
      channelId: dto.channelId || null,
      paymentToolId: dto.paymentToolId || null,
      startDate: dto.startDate || '2026-01-01',
      endDate: dto.endDate || '2026-12-31',
    });
    return this.ruleRepo.save(rule);
  }

  // 編輯活動規則
  async updateRule(
    ruleId: string,
    dto: {
      name?: string;
      campaignName?: string;
      rate?: number;
      bonusRate?: number;
      monthlyCap?: number;
      maxCashback?: number;
      channelId?: string;
      paymentToolId?: string;
      startDate?: string;
      endDate?: string;
    },
  ): Promise<CashbackRule> {
    const rule = await this.ruleRepo.findOne({ where: { id: ruleId } });
    if (!rule) {
      throw new NotFoundException('找不到指定活動規則');
    }

    if (dto.campaignName !== undefined || dto.name !== undefined) {
      rule.campaignName = (dto.campaignName || dto.name || '').trim();
    }
    if (dto.rate !== undefined || dto.bonusRate !== undefined) {
      rule.rate = Number(dto.rate ?? dto.bonusRate);
    }
    if (dto.maxCashback !== undefined || dto.monthlyCap !== undefined) {
      rule.maxCashback =
        dto.maxCashback !== undefined
          ? Number(dto.maxCashback)
          : dto.monthlyCap !== undefined
          ? Number(dto.monthlyCap)
          : undefined;
    }
    if (dto.channelId !== undefined) {
      rule.channelId = dto.channelId || null;
    }
    if (dto.paymentToolId !== undefined) {
      rule.paymentToolId = dto.paymentToolId || null;
    }
    if (dto.startDate !== undefined) {
      rule.startDate = dto.startDate;
    }
    if (dto.endDate !== undefined) {
      rule.endDate = dto.endDate;
    }

    return this.ruleRepo.save(rule);
  }

  // 刪除活動規則
  async deleteRule(ruleId: string): Promise<{ success: boolean }> {
    const rule = await this.ruleRepo.findOne({ where: { id: ruleId } });
    if (!rule) {
      throw new NotFoundException('找不到此活動規則');
    }
    await this.ruleRepo.remove(rule);
    return { success: true };
  }

  // 取得當期結帳週期統計
  async getCardSummaries(userId: string, cycleKey: string) {
    const cards = await this.getUserCards(userId);
    const cardIds = cards.map((c) => c.id);
    if (cardIds.length === 0) return [];

    const summaries = await this.summaryRepo
      .createQueryBuilder('summary')
      .leftJoinAndSelect('summary.ruleUsages', 'ruleUsages')
      .where('summary.paymentMethodId IN (:...cardIds)', { cardIds })
      .andWhere('summary.cycleKey = :cycleKey', { cycleKey })
      .getMany();

    return cards.map((card) => {
      const summary = summaries.find((s) => s.paymentMethodId === card.id);
      return {
        card,
        cycleKey,
        totalSpent: summary ? Number(summary.totalSpent) : 0,
        totalCashback: summary ? Number(summary.totalCashback) : 0,
        ruleUsages: summary?.ruleUsages || [],
      };
    });
  }
}
