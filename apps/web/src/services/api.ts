// API 串接與資料模型轉換
const BASE_URL = '/api';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  isGoogleLinked: boolean;
  defaultWalletId?: string;
  totalWallets: number;
  totalTransactions: number;
  joinedAt: string;
}

export interface WalletMemberInfo {
  id: string;
  userId: string;
  displayName: string;
  email: string;
  role: 'OWNER' | 'EDITOR' | 'VIEWER' | 'MEMBER';
  joinedAt?: string;
}

export interface WalletSummary {
  totalSpent: number;
  totalCashback: number;
  transactionCount: number;
  recentTransactions: {
    id: string;
    amount: number;
    netAmount: number;
    cashback: number;
    channelName: string;
    note?: string;
    date: string;
  }[];
}

export interface Wallet {
  id: string;
  name: string;
  isShared: boolean;
  inviteCode: string;
  currentUserRole?: 'OWNER' | 'EDITOR' | 'VIEWER' | 'MEMBER';
  isOwner?: boolean;
  membersCount?: number;
  isBillingEnabled?: boolean;
  billingDay?: number | null;
}

export interface StatementItem {
  id: string;
  date: string;
  item: string;
  note?: string;
  originalAmount: number;
  cashbackAmount: number;
  netAmount: number;
  paymentSnapshot?: string;
  channelSnapshot?: string;
}

export interface AvailableCycle {
  key: string;
  label: string;
  startDate: string;
  endDate: string;
  count: number;
}

export interface WalletStatementReport {
  wallet: {
    id: string;
    name: string;
    isBillingEnabled: boolean;
    billingDay: number | null;
  };
  activeCycleKey: string;
  activeCycleLabel: string;
  startDate: string;
  endDate: string;
  availableCycles: AvailableCycle[];
  summary: {
    totalOriginalAmount: number;
    totalCashbackAmount: number;
    totalNetAmount: number;
    count: number;
  };
  items: StatementItem[];
}

export interface PaymentTool {
  id: string;
  name: string;
  icon: string;
  requiresPaymentMethod: boolean;
}

export interface Bank {
  id: string;
  code: string;
  name: string;
  shortName: string;
  color: string;
  icon?: string;
  logoUrl?: string;
  isSystem: boolean;
}

export interface CashbackRule {
  id: string;
  name?: string;
  campaignName?: string;
  bonusRate?: number;
  rate?: number;
  monthlyCap?: number;
  maxCashback?: number;
  channelId?: string;
  paymentToolId?: string;
  startDate?: string;
  endDate?: string;
  channel?: Channel;
  paymentTool?: PaymentTool;
}

export interface Card {
  id: string;
  bankId?: string;
  bankName: string;
  cardName: string;
  billingCycleDay: number;
  baseCashbackRate: number;
  cardColor?: string;
  imageUrl?: string;
  isCatalog?: boolean;
  isDiscontinued?: boolean;
  catalogCardId?: string;
  last4Digits?: string;
  cardLastFour?: string;
  maskedLastFour?: string;
  expiryDate?: string;
  note?: string;
  bank?: Bank;
  rules?: CashbackRule[];
}

export interface ApplicableCardInfo {
  ruleId: string;
  campaignName: string;
  rate: number;
  maxCashback?: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  paymentMethod: {
    id: string;
    cardName: string;
    bankName: string;
    billingCycleDay: number;
    baseCashbackRate: number;
  };
  paymentTool?: {
    id: string;
    name: string;
    icon: string;
  };
}

export interface ChannelCategory {
  id: string;
  code: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  isSystem: boolean;
  createdAt?: string;
}

export interface Channel {
  id: string;
  name: string;
  icon: string;
  category?: string;
  isCustom: boolean;
}

export interface TransactionRecord {
  id: string;
  originalAmount: number;
  cashbackAmount: number;
  netAmount: number;
  transactionDate: string;
  cycleKey: string;
  paymentSnapshot: string;
  channelSnapshot: string;
  note?: string;
  wallets?: { walletId: string; isPrimary: boolean }[];
}

export interface CalendarSummary {
  yearMonth: string;
  totalMonthSpent: number;
  totalMonthCashback: number;
  daily: Record<string, { totalSpent: number; totalCashback: number; count: number }>;
  channelBreakdown: { name: string; amount: number; percentage: number }[];
  transactions: TransactionRecord[];
}

const CARD_COLORS = [
  'from-zinc-900 to-zinc-700',
  'from-amber-700 to-stone-800',
  'from-sky-900 to-indigo-950',
  'from-emerald-900 to-teal-950',
];

export const getCurrentUserId = (): string => {
  return localStorage.getItem('kiiro_user_id') || 'default-user';
};

export const api = {
  async getWallets(userId?: string): Promise<Wallet[]> {
    const effectiveUserId = userId || getCurrentUserId();
    try {
      const res = await fetch(`${BASE_URL}/wallets?userId=${effectiveUserId}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return (data || []).map((w: any) => ({
        id: w.id,
        name: w.name,
        isShared: w.type === 'SHARED' || Boolean(w.isShared),
        inviteCode: w.inviteCode || '',
        currentUserRole: w.currentUserRole || 'OWNER',
        isOwner: w.isOwner ?? true,
        membersCount: w.membersCount || 1,
        isBillingEnabled: Boolean(w.isBillingEnabled),
        billingDay: w.billingDay || null,
      }));
    } catch {
      return [
        { id: 'w-personal', name: '日常個人帳本', isShared: false, inviteCode: 'MY2026', currentUserRole: 'OWNER', isOwner: true, membersCount: 1, isBillingEnabled: false, billingDay: null },
      ];
    }
  },

  async createWallet(
    userId: string = getCurrentUserId(),
    name: string,
    isShared = true,
    isBillingEnabled = false,
    billingDay = 10,
  ): Promise<Wallet> {
    const effectiveUserId = userId || getCurrentUserId();
    const res = await fetch(`${BASE_URL}/wallets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: effectiveUserId, name, isShared, isBillingEnabled, billingDay }),
    });
    if (!res.ok) {
      throw new Error('建立帳本失敗');
    }
    const w = await res.json();
    return {
      id: w.id,
      name: w.name,
      isShared: w.type === 'SHARED' || Boolean(w.isShared),
      inviteCode: w.inviteCode || '',
      currentUserRole: 'OWNER',
      isOwner: true,
      membersCount: 1,
      isBillingEnabled: Boolean(w.isBillingEnabled),
      billingDay: w.billingDay || null,
    };
  },

  async updateWallet(
    walletId: string,
    name: string,
    isShared?: boolean,
    isBillingEnabled?: boolean,
    billingDay?: number | null,
  ): Promise<Wallet> {
    const res = await fetch(`${BASE_URL}/wallets/${walletId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, isShared, isBillingEnabled, billingDay }),
    });
    if (!res.ok) {
      throw new Error('更新帳本失敗');
    }
    const w = await res.json();
    return {
      id: w.id,
      name: w.name,
      isShared: w.type === 'SHARED' || Boolean(w.isShared),
      inviteCode: w.inviteCode || '',
      isBillingEnabled: Boolean(w.isBillingEnabled),
      billingDay: w.billingDay || null,
    };
  },

  async getWalletStatement(walletId: string, cycleKey?: string): Promise<WalletStatementReport> {
    const url = cycleKey
      ? `${BASE_URL}/wallets/${walletId}/statement?cycleKey=${encodeURIComponent(cycleKey)}`
      : `${BASE_URL}/wallets/${walletId}/statement`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error('取得帳本結帳報表失敗');
    }
    return await res.json();
  },

  async deleteWallet(walletId: string, userId?: string): Promise<void> {
    const effectiveUserId = userId || getCurrentUserId();
    const res = await fetch(`${BASE_URL}/wallets/${walletId}?userId=${effectiveUserId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '刪除帳本失敗');
    }
  },

  async joinWallet(arg1: string, arg2?: string): Promise<Wallet> {
    const effectiveUserId = arg2 !== undefined ? arg1 : getCurrentUserId();
    const inviteCode = arg2 !== undefined ? arg2 : arg1;
    const res = await fetch(`${BASE_URL}/wallets/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: effectiveUserId, inviteCode }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '加入帳本失敗，請確認邀請碼');
    }
    const w = await res.json();
    return {
      id: w.id,
      name: w.name,
      isShared: true,
      inviteCode: w.inviteCode || inviteCode,
      currentUserRole: 'EDITOR',
      isOwner: false,
    };
  },

  async getWalletMembers(walletId: string): Promise<WalletMemberInfo[]> {
    try {
      const res = await fetch(`${BASE_URL}/wallets/${walletId}/members`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch {
      return [
        { id: 'm-1', userId: 'default-user', displayName: 'Alex (你)', email: 'alex.chang@kiiro.app', role: 'OWNER' },
      ];
    }
  },

  async addWalletMember(
    walletId: string,
    displayName: string,
    email: string,
    role = 'VIEWER',
  ): Promise<WalletMemberInfo> {
    const res = await fetch(`${BASE_URL}/wallets/${walletId}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName, email, role }),
    });
    if (!res.ok) {
      throw new Error('新增成員失敗');
    }
    return await res.json();
  },

  async updateWalletMemberRole(walletId: string, memberId: string, role: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/wallets/${walletId}/members/${memberId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    if (!res.ok) throw new Error('修改成員權限失敗');
    return await res.json();
  },

  async removeWalletMember(walletId: string, memberId: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/wallets/${walletId}/members/${memberId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '移除成員失敗');
    }
  },

  async getWalletSummary(walletId: string): Promise<WalletSummary> {
    try {
      const res = await fetch(`${BASE_URL}/wallets/${walletId}/summary`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch {
      return {
        totalSpent: 0,
        totalCashback: 0,
        transactionCount: 0,
        recentTransactions: [],
      };
    }
  },

  async getChannels(): Promise<Channel[]> {
    try {
      const res = await fetch(`${BASE_URL}/channels`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return (data || []).map((ch: any) => ({
        id: ch.id,
        name: ch.name,
        icon: ch.icon || 'tag',
        category: ch.category || 'GENERAL',
        isCustom: !ch.isSystem,
      }));
    } catch {
      return [];
    }
  },

  async createChannel(name: string, icon = 'tag', category = 'GENERAL'): Promise<Channel> {
    const res = await fetch(`${BASE_URL}/channels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, icon, category }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '新增通路失敗');
    }
    const ch = await res.json();
    return {
      id: ch.id,
      name: ch.name,
      icon: ch.icon || icon,
      category: ch.category || category,
      isCustom: true,
    };
  },

  async updateChannel(
    id: string,
    updates: { name?: string; icon?: string; category?: string },
  ): Promise<Channel> {
    const res = await fetch(`${BASE_URL}/channels/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '更新通路失敗');
    }
    const ch = await res.json();
    return {
      id: ch.id,
      name: ch.name,
      icon: ch.icon || 'tag',
      category: ch.category || 'GENERAL',
      isCustom: !ch.isSystem,
    };
  },

  async deleteChannel(id: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/channels/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '刪除通路失敗');
    }
  },

  async getChannelApplicableCards(channelId: string): Promise<ApplicableCardInfo[]> {
    const res = await fetch(`${BASE_URL}/channels/${channelId}/applicable-cards`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '反查優惠卡片失敗');
    }
    return res.json();
  },

  async getChannelCategories(): Promise<ChannelCategory[]> {
    try {
      const res = await fetch(`${BASE_URL}/channels/categories`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch {
      return [
        { id: 'cat-1', code: 'DINING', name: '餐飲美食', description: '咖啡、餐廳、手搖、外送平台', icon: 'utensils', color: 'amber', isSystem: true },
        { id: 'cat-2', code: 'SHOPPING', name: '購物百貨', description: '超商、量販、大型網購、服飾穿搭', icon: 'shopping-bag', color: 'indigo', isSystem: true },
        { id: 'cat-3', code: 'TRANSPORT', name: '交通出行', description: '捷運高鐵、計程乘車、機票旅遊、加油能源', icon: 'train', color: 'sky', isSystem: true },
        { id: 'cat-4', code: 'ENTERTAINMENT', name: '休閒娛樂', description: '影音劇院、串流平台、書店文教', icon: 'film', color: 'purple', isSystem: true },
        { id: 'cat-5', code: 'DIGITAL', name: '數位生活', description: '3C科技、電信資費、軟體服務', icon: 'smartphone', color: 'blue', isSystem: true },
        { id: 'cat-6', code: 'HEALTH', name: '美妝保健', description: '藥妝門市、個人護理、健身醫療', icon: 'heart-pulse', color: 'rose', isSystem: true },
        { id: 'cat-7', code: 'GENERAL', name: '日常綜合', description: '生活雜支、專屬標籤、其他消費', icon: 'tag', color: 'stone', isSystem: true },
      ];
    }
  },

  async createChannelCategory(dto: {
    name: string;
    description?: string;
    color?: string;
    icon?: string;
  }): Promise<ChannelCategory> {
    const res = await fetch(`${BASE_URL}/channels/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '新增類別失敗');
    }
    return res.json();
  },

  async updateChannelCategory(
    id: string,
    dto: {
      name?: string;
      description?: string;
      color?: string;
      icon?: string;
    },
  ): Promise<ChannelCategory> {
    const res = await fetch(`${BASE_URL}/channels/categories/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '更新類別失敗');
    }
    return res.json();
  },

  async deleteChannelCategory(id: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/channels/categories/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '刪除類別失敗');
    }
  },

  async getPaymentTools(): Promise<PaymentTool[]> {
    try {
      const res = await fetch(`${BASE_URL}/payment-methods/tools`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return (data || []).map((t: any) => ({
        id: t.id,
        name: t.name,
        icon: t.code?.toLowerCase() || 'credit_card',
        requiresPaymentMethod: t.requiresFundingCard ?? t.requiresPaymentMethod ?? false,
      }));
    } catch {
      return [
        { id: 'pt-linepay', name: 'LINE Pay', icon: 'line_pay', requiresPaymentMethod: true },
        { id: 'pt-jkopay', name: '街口支付', icon: 'jkopay', requiresPaymentMethod: true },
        { id: 'pt-applepay', name: 'Apple Pay', icon: 'apple', requiresPaymentMethod: true },
        { id: 'pt-card', name: '實體信用卡', icon: 'credit_card', requiresPaymentMethod: true },
        { id: 'pt-cash', name: '現金', icon: 'payments', requiresPaymentMethod: false },
      ];
    }
  },

  async getBanks(): Promise<Bank[]> {
    try {
      const res = await fetch(`${BASE_URL}/payment-methods/banks`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch {
      return [
        { id: 'b-013', code: '013', name: '國泰世華商業銀行', shortName: '國泰世華', color: 'emerald', isSystem: true },
        { id: 'b-812', code: '812', name: '台新國際商業銀行', shortName: '台新銀行', color: 'rose', isSystem: true },
        { id: 'b-808', code: '808', name: '玉山商業銀行', shortName: '玉山銀行', color: 'emerald', isSystem: true },
        { id: 'b-822', code: '822', name: '中國信託商業銀行', shortName: '中國信託', color: 'emerald', isSystem: true },
        { id: 'b-012', code: '012', name: '台北富邦商業銀行', shortName: '台北富邦', color: 'sky', isSystem: true },
        { id: 'b-807', code: '807', name: '永豐商業銀行', shortName: '永豐銀行', color: 'amber', isSystem: true },
        { id: 'b-803', code: '803', name: '聯邦商業銀行', shortName: '聯邦銀行', color: 'blue', isSystem: true },
        { id: 'b-810', code: '810', name: '星展銀行（台灣）', shortName: '星展銀行', color: 'rose', isSystem: true },
        { id: 'b-007', code: '007', name: '第一商業銀行', shortName: '第一銀行', color: 'emerald', isSystem: true },
        { id: 'b-008', code: '008', name: '華南商業銀行', shortName: '華南銀行', color: 'rose', isSystem: true },
      ];
    }
  },

  // ===== 系統卡片資料庫 (Catalog) =====

  async getCardCatalog(): Promise<Card[]> {
    try {
      const res = await fetch(`${BASE_URL}/payment-methods/catalog`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return (data || []).map((c: any, index: number) => ({
        id: c.id,
        bankId: c.bankId,
        bankName: c.bankName,
        cardName: c.cardName,
        billingCycleDay: Number(c.billingStatementDay || c.billingCycleDay || 10),
        baseCashbackRate: Number(c.defaultCashbackRate ?? c.baseCashbackRate ?? 1.0),
        cardColor: c.cardColor || CARD_COLORS[index % CARD_COLORS.length],
        imageUrl: c.imageUrl || '',
        isCatalog: true,
        isDiscontinued: Boolean(c.isDiscontinued),
        bank: c.bank,
        rules: (c.rules || []).map((r: any) => ({
          id: r.id,
          name: r.campaignName || r.name,
          campaignName: r.campaignName || r.name,
          bonusRate: Number(r.rate ?? r.bonusRate ?? 0),
          rate: Number(r.rate ?? r.bonusRate ?? 0),
          monthlyCap: r.maxCashback ?? r.monthlyCap,
          maxCashback: r.maxCashback ?? r.monthlyCap,
          channelId: r.channelId,
          paymentToolId: r.paymentToolId,
          startDate: r.startDate,
          endDate: r.endDate,
          channel: r.channel,
          paymentTool: r.paymentTool,
        })),
      }));
    } catch {
      return [];
    }
  },

  async createCatalogCard(data: Partial<Card>): Promise<Card> {
    const res = await fetch(`${BASE_URL}/payment-methods/catalog`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bankId: data.bankId,
        bankName: data.bankName,
        cardName: data.cardName,
        billingStatementDay: data.billingCycleDay || 10,
        defaultCashbackRate: data.baseCashbackRate ?? 1.0,
        cardColor: data.cardColor || CARD_COLORS[0],
        imageUrl: data.imageUrl,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '收錄卡片失敗');
    }
    return res.json();
  },

  async deleteCatalogCard(cardId: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/payment-methods/cards/${cardId}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('刪除卡片失敗');
  },

  // ===== 使用者個人持卡 (My Cards Holdings) =====

  async getCards(userId?: string): Promise<Card[]> {
    const effectiveUserId = userId || getCurrentUserId();
    try {
      const res = await fetch(`${BASE_URL}/payment-methods/cards?userId=${effectiveUserId}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return (data || []).map((c: any, index: number) => ({
        id: c.id,
        bankId: c.bankId,
        bankName: c.bankName,
        cardName: c.cardName,
        billingCycleDay: Number(c.billingStatementDay || c.billingCycleDay || 10),
        baseCashbackRate: Number(c.defaultCashbackRate ?? c.baseCashbackRate ?? 0.5),
        cardColor: c.cardColor || CARD_COLORS[index % CARD_COLORS.length],
        imageUrl: c.imageUrl || '',
        isCatalog: false,
        isDiscontinued: Boolean(c.isDiscontinued),
        catalogCardId: c.catalogCardId || null,
        last4Digits: c.cardLastFour || c.last4Digits || '',
        cardLastFour: c.cardLastFour || '',
        maskedLastFour: c.maskedLastFour || (c.cardLastFour ? `•••• ${c.cardLastFour}` : '•••• ••••'),
        expiryDate: c.expiryDate || '',
        note: c.note || '',
        bank: c.bank,
        rules: (c.rules || []).map((r: any) => ({
          id: r.id,
          name: r.campaignName || r.name,
          campaignName: r.campaignName || r.name,
          bonusRate: Number(r.rate ?? r.bonusRate ?? 0),
          rate: Number(r.rate ?? r.bonusRate ?? 0),
          monthlyCap: r.maxCashback ?? r.monthlyCap,
          maxCashback: r.maxCashback ?? r.monthlyCap,
          channelId: r.channelId,
          paymentToolId: r.paymentToolId,
          startDate: r.startDate,
          endDate: r.endDate,
          channel: r.channel,
          paymentTool: r.paymentTool,
        })),
      }));
    } catch {
      return [];
    }
  },

  async getCard(cardId: string): Promise<Card> {
    const res = await fetch(`${BASE_URL}/payment-methods/cards/${cardId}`);
    if (!res.ok) throw new Error('無法取得信用卡詳情');
    const c = await res.json();
    return {
      id: c.id,
      bankId: c.bankId,
      bankName: c.bankName,
      cardName: c.cardName,
      billingCycleDay: Number(c.billingStatementDay || c.billingCycleDay || 10),
      baseCashbackRate: Number(c.defaultCashbackRate ?? c.baseCashbackRate ?? 0.5),
      cardColor: c.cardColor || CARD_COLORS[0],
      imageUrl: c.imageUrl || '',
      isCatalog: Boolean(c.isCatalog),
      isDiscontinued: Boolean(c.isDiscontinued),
      catalogCardId: c.catalogCardId || null,
      last4Digits: c.cardLastFour || '',
      cardLastFour: c.cardLastFour || '',
      maskedLastFour: c.maskedLastFour || (c.cardLastFour ? `•••• ${c.cardLastFour}` : '•••• ••••'),
      expiryDate: c.expiryDate || '',
      note: c.note || '',
      bank: c.bank,
      rules: (c.rules || []).map((r: any) => ({
        id: r.id,
        name: r.campaignName || r.name,
        campaignName: r.campaignName || r.name,
        bonusRate: Number(r.rate ?? r.bonusRate ?? 0),
        rate: Number(r.rate ?? r.bonusRate ?? 0),
        monthlyCap: r.maxCashback ?? r.monthlyCap,
        maxCashback: r.maxCashback ?? r.monthlyCap,
        channelId: r.channelId,
        paymentToolId: r.paymentToolId,
        startDate: r.startDate,
        endDate: r.endDate,
        channel: r.channel,
        paymentTool: r.paymentTool,
      })),
    };
  },

  async createCard(userId: string = getCurrentUserId(), data: Partial<Card>): Promise<Card> {
    const effectiveUserId = userId || getCurrentUserId();
    const res = await fetch(`${BASE_URL}/payment-methods/cards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: effectiveUserId,
        catalogCardId: data.catalogCardId,
        bankId: data.bankId,
        bankName: data.bankName,
        cardName: data.cardName,
        billingStatementDay: data.billingCycleDay || 10,
        defaultCashbackRate: data.baseCashbackRate ?? 0.5,
        cardColor: data.cardColor || CARD_COLORS[0],
        imageUrl: data.imageUrl,
        cardLastFour: data.cardLastFour || data.last4Digits,
        expiryDate: data.expiryDate,
        note: data.note,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '新增信用卡失敗');
    }
    const c = await res.json();
    return {
      id: c.id,
      bankId: c.bankId,
      bankName: c.bankName,
      cardName: c.cardName,
      billingCycleDay: Number(c.billingStatementDay || 10),
      baseCashbackRate: Number(c.defaultCashbackRate ?? 0.5),
      cardColor: c.cardColor || CARD_COLORS[0],
      imageUrl: c.imageUrl || '',
      catalogCardId: c.catalogCardId,
      last4Digits: c.cardLastFour || '',
      cardLastFour: c.cardLastFour || '',
      maskedLastFour: c.maskedLastFour || (c.cardLastFour ? `•••• ${c.cardLastFour}` : '•••• ••••'),
      expiryDate: c.expiryDate || '',
      note: c.note || '',
      bank: c.bank,
      rules: c.rules || [],
    };
  },

  async updateCard(cardId: string, data: Partial<Card>): Promise<Card> {
    const res = await fetch(`${BASE_URL}/payment-methods/cards/${cardId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bankId: data.bankId,
        bankName: data.bankName,
        cardName: data.cardName,
        billingStatementDay: data.billingCycleDay,
        defaultCashbackRate: data.baseCashbackRate,
        cardColor: data.cardColor,
        imageUrl: data.imageUrl,
        isDiscontinued: data.isDiscontinued,
        cardLastFour: data.cardLastFour || data.last4Digits,
        expiryDate: data.expiryDate,
        note: data.note,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '更新信用卡失敗');
    }
    const c = await res.json();
    return {
      id: c.id,
      bankId: c.bankId,
      bankName: c.bankName,
      cardName: c.cardName,
      billingCycleDay: Number(c.billingStatementDay || 10),
      baseCashbackRate: Number(c.defaultCashbackRate ?? 0.5),
      cardColor: c.cardColor || CARD_COLORS[0],
      imageUrl: c.imageUrl || '',
      isCatalog: Boolean(c.isCatalog),
      isDiscontinued: Boolean(c.isDiscontinued),
      catalogCardId: c.catalogCardId,
      last4Digits: c.cardLastFour || '',
      cardLastFour: c.cardLastFour || '',
      maskedLastFour: c.maskedLastFour || (c.cardLastFour ? `•••• ${c.cardLastFour}` : '•••• ••••'),
      expiryDate: c.expiryDate || '',
      note: c.note || '',
      bank: c.bank,
      rules: c.rules || [],
    };
  },

  async deleteCard(cardId: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/payment-methods/cards/${cardId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '刪除信用卡失敗');
    }
  },

  async addCardRule(cardId: string, data: Partial<CashbackRule>): Promise<CashbackRule> {
    const res = await fetch(`${BASE_URL}/payment-methods/cards/${cardId}/rules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        campaignName: data.campaignName || data.name,
        rate: data.rate ?? data.bonusRate,
        maxCashback: data.maxCashback ?? data.monthlyCap,
        channelId: data.channelId,
        paymentToolId: data.paymentToolId,
        startDate: data.startDate,
        endDate: data.endDate,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '新增回饋規則失敗');
    }
    const r = await res.json();
    return {
      id: r.id,
      name: r.campaignName,
      campaignName: r.campaignName,
      bonusRate: Number(r.rate),
      rate: Number(r.rate),
      monthlyCap: r.maxCashback,
      maxCashback: r.maxCashback,
      channelId: r.channelId,
      paymentToolId: r.paymentToolId,
      startDate: r.startDate,
      endDate: r.endDate,
    };
  },

  async updateCardRule(ruleId: string, data: Partial<CashbackRule>): Promise<CashbackRule> {
    const res = await fetch(`${BASE_URL}/payment-methods/rules/${ruleId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        campaignName: data.campaignName || data.name,
        rate: data.rate ?? data.bonusRate,
        maxCashback: data.maxCashback ?? data.monthlyCap,
        channelId: data.channelId,
        paymentToolId: data.paymentToolId,
        startDate: data.startDate,
        endDate: data.endDate,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '更新活動規則失敗');
    }
    const r = await res.json();
    return {
      id: r.id,
      name: r.campaignName,
      campaignName: r.campaignName,
      bonusRate: Number(r.rate),
      rate: Number(r.rate),
      monthlyCap: r.maxCashback,
      maxCashback: r.maxCashback,
      channelId: r.channelId,
      paymentToolId: r.paymentToolId,
      startDate: r.startDate,
      endDate: r.endDate,
    };
  },

  async deleteCardRule(ruleId: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/payment-methods/rules/${ruleId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || '刪除活動規則失敗');
    }
  },

  async getCalendar(walletId: string, yearMonth = '2026-09'): Promise<CalendarSummary> {
    try {
      const res = await fetch(`${BASE_URL}/transactions/calendar/${walletId}?yearMonth=${yearMonth}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return {
        yearMonth: data.yearMonth || yearMonth,
        totalMonthSpent: Number(data.totalMonthSpent || 0),
        totalMonthCashback: Number(data.totalMonthCashback || 0),
        daily: data.daily || {},
        channelBreakdown: data.channelBreakdown || [],
        transactions: (data.transactions || []).map((t: any) => ({
          id: t.id,
          originalAmount: Number(t.originalAmount),
          cashbackAmount: Number(t.cashbackAmount),
          netAmount: Number(t.netAmount),
          transactionDate: typeof t.transactionDate === 'string' ? t.transactionDate : new Date(t.transactionDate).toISOString().slice(0, 10),
          cycleKey: t.cycleKey,
          paymentSnapshot: t.paymentSnapshot,
          channelSnapshot: t.channelSnapshot,
          note: t.note,
          wallets: t.wallets,
        })),
      };
    } catch {
      return {
        yearMonth,
        totalMonthSpent: 0,
        totalMonthCashback: 0,
        daily: {},
        channelBreakdown: [],
        transactions: [],
      };
    }
  },

  async createTransaction(payload: any): Promise<TransactionRecord> {
    const finalPayload = {
      ...payload,
      userId: payload.userId || getCurrentUserId(),
    };
    const res = await fetch(`${BASE_URL}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(finalPayload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: '記帳失敗' }));
      throw new Error(err.message || '記帳失敗');
    }
    const t = await res.json();
    return {
      id: t.id,
      originalAmount: Number(t.originalAmount),
      cashbackAmount: Number(t.cashbackAmount),
      netAmount: Number(t.netAmount),
      transactionDate: typeof t.transactionDate === 'string' ? t.transactionDate : new Date(t.transactionDate).toISOString().slice(0, 10),
      cycleKey: t.cycleKey,
      paymentSnapshot: t.paymentSnapshot,
      channelSnapshot: t.channelSnapshot,
      note: t.note,
      wallets: t.wallets,
    };
  },

  async getGoogleAuthConfig(): Promise<{ clientId: string }> {
    try {
      const res = await fetch(`${BASE_URL}/users/auth/google/config`);
      if (res.ok) {
        return await res.json();
      }
    } catch {}
    return {
      clientId:
        (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID ||
        '503795136913-qtboj48f54lhf02g177fsv76v69uuer6.apps.googleusercontent.com',
    };
  },

  async loginWithGoogle(
    credential: string,
  ): Promise<{ success: boolean; user: UserProfile; token: string }> {
    const res = await fetch(`${BASE_URL}/users/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Google 登入失敗');
    }
    return await res.json();
  },

  async getUserProfile(userId?: string): Promise<UserProfile> {
    const effectiveUserId = userId || localStorage.getItem('kiiro_user_id') || 'default-user';
    const query = `?userId=${encodeURIComponent(effectiveUserId)}`;
    const res = await fetch(`${BASE_URL}/users/me${query}`);
    if (!res.ok) {
      throw new Error('無法載入使用者個人資料');
    }
    return res.json();
  },

  async updateUserProfile(displayName: string, userId?: string): Promise<UserProfile> {
    const effectiveUserId = userId || localStorage.getItem('kiiro_user_id') || 'default-user';
    const res = await fetch(`${BASE_URL}/users/me`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName, userId: effectiveUserId }),
    });
    if (!res.ok) {
      throw new Error('無法更新個人資料');
    }
    return res.json();
  },
};
