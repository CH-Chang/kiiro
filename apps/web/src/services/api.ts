// API 串接與本地快取容錯
const BASE_URL = '/api';

export interface Wallet {
  id: string;
  name: string;
  isShared: boolean;
  inviteCode: string;
}

export interface PaymentTool {
  id: string;
  name: string;
  icon: string;
  requiresPaymentMethod: boolean;
}

export interface CashbackRule {
  id: string;
  name: string;
  bonusRate: number;
  monthlyCap?: number;
  channelId?: string;
  startDate?: string;
  endDate?: string;
}

export interface Card {
  id: string;
  bankName: string;
  cardName: string;
  billingCycleDay: number;
  baseCashbackRate: number;
  cardColor?: string;
  last4Digits?: string;
  rules?: CashbackRule[];
}

export interface Channel {
  id: string;
  name: string;
  icon: string;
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

export const api = {
  async getWallets(userId = 'default-user'): Promise<Wallet[]> {
    try {
      const res = await fetch(`${BASE_URL}/wallets?userId=${userId}`);
      if (!res.ok) throw new Error();
      return await res.json();
    } catch {
      return [
        { id: 'w-personal', name: '日常個人帳本', isShared: false, inviteCode: 'MY2026' },
        { id: 'w-hk', name: '香港旅行專案', isShared: true, inviteCode: 'HK2026' },
      ];
    }
  },

  async createWallet(userId: string, name: string, isShared = true): Promise<Wallet> {
    try {
      const res = await fetch(`${BASE_URL}/wallets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, name, isShared }),
      });
      if (!res.ok) throw new Error();
      return await res.json();
    } catch {
      return {
        id: `w-${Date.now()}`,
        name,
        isShared,
        inviteCode: Math.random().toString(36).substring(2, 8).toUpperCase(),
      };
    }
  },

  async joinWallet(userId: string, inviteCode: string): Promise<Wallet> {
    try {
      const res = await fetch(`${BASE_URL}/wallets/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, inviteCode }),
      });
      if (!res.ok) throw new Error();
      return await res.json();
    } catch {
      return {
        id: `w-joined-${Date.now()}`,
        name: `邀請加入帳本 (${inviteCode.toUpperCase()})`,
        isShared: true,
        inviteCode: inviteCode.toUpperCase(),
      };
    }
  },

  async getChannels(): Promise<Channel[]> {
    try {
      const res = await fetch(`${BASE_URL}/channels`);
      if (!res.ok) throw new Error();
      return await res.json();
    } catch {
      return [
        { id: 'ch-1', name: '一般實體消費', icon: 'storefront', isCustom: false },
        { id: 'ch-2', name: '超商便利商店', icon: 'local_convenience_store', isCustom: false },
        { id: 'ch-3', name: '外送平台 (UberEats/Foodpanda)', icon: 'delivery_dining', isCustom: false },
        { id: 'ch-4', name: '大型網購 (蝦皮/momo/PChome)', icon: 'shopping_cart', isCustom: false },
        { id: 'ch-5', name: '餐廳餐飲', icon: 'restaurant', isCustom: false },
        { id: 'ch-6', name: '交通出行 (高鐵/捷運/計程車)', icon: 'directions_subway', isCustom: false },
      ];
    }
  },

  async createChannel(name: string, icon = 'tag'): Promise<Channel> {
    try {
      const res = await fetch(`${BASE_URL}/channels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, icon }),
      });
      if (!res.ok) throw new Error();
      return await res.json();
    } catch {
      return { id: `ch-${Date.now()}`, name, icon, isCustom: true };
    }
  },

  async getPaymentTools(): Promise<PaymentTool[]> {
    try {
      const res = await fetch(`${BASE_URL}/payment-methods/tools`);
      if (!res.ok) throw new Error();
      return await res.json();
    } catch {
      return [
        { id: 'pt-1', name: 'LINE Pay', icon: 'line_pay', requiresPaymentMethod: true },
        { id: 'pt-2', name: '街口支付', icon: 'jkopay', requiresPaymentMethod: true },
        { id: 'pt-3', name: 'Apple Pay', icon: 'apple', requiresPaymentMethod: true },
        { id: 'pt-4', name: '實體信用卡', icon: 'credit_card', requiresPaymentMethod: true },
        { id: 'pt-5', name: '現金', icon: 'payments', requiresPaymentMethod: false },
      ];
    }
  },

  async getCards(userId = 'default-user'): Promise<Card[]> {
    try {
      const res = await fetch(`${BASE_URL}/payment-methods/cards?userId=${userId}`);
      if (!res.ok) throw new Error();
      return await res.json();
    } catch {
      return [
        {
          id: 'card-1',
          bankName: '台新銀行',
          cardName: '黑狗卡 (@GoGo)',
          billingCycleDay: 15,
          baseCashbackRate: 0.5,
          cardColor: 'from-zinc-900 to-zinc-700',
          last4Digits: '8821',
          rules: [
            {
              id: 'cr-1',
              name: '行動支付加碼 3.3%',
              bonusRate: 3.3,
              monthlyCap: 1000,
              startDate: '2026-01-01',
              endDate: '2026-12-31',
            },
          ],
        },
        {
          id: 'card-2',
          bankName: '國泰世華',
          cardName: 'CUBE卡',
          billingCycleDay: 20,
          baseCashbackRate: 0.3,
          cardColor: 'from-amber-700 to-stone-800',
          last4Digits: '3410',
          rules: [
            {
              id: 'cr-2',
              name: '樂饗購加碼 3.0%',
              bonusRate: 3.0,
              monthlyCap: 600,
              startDate: '2026-07-01',
              endDate: '2026-12-31',
            },
          ],
        },
      ];
    }
  },

  async createCard(userId: string, data: Partial<Card>): Promise<Card> {
    try {
      const res = await fetch(`${BASE_URL}/payment-methods/cards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, ...data }),
      });
      if (!res.ok) throw new Error();
      return await res.json();
    } catch {
      return {
        id: `card-${Date.now()}`,
        bankName: data.bankName || '新發卡銀行',
        cardName: data.cardName || '自訂信用卡',
        billingCycleDay: data.billingCycleDay || 1,
        baseCashbackRate: data.baseCashbackRate || 0,
        cardColor: data.cardColor || 'from-neutral-800 to-neutral-700',
        last4Digits: data.last4Digits || '0000',
        rules: [],
      };
    }
  },

  async addCardRule(cardId: string, data: Partial<CashbackRule>): Promise<CashbackRule> {
    try {
      const res = await fetch(`${BASE_URL}/payment-methods/cards/${cardId}/rules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error();
      return await res.json();
    } catch {
      return {
        id: `rule-${Date.now()}`,
        name: data.name || '加碼規則',
        bonusRate: data.bonusRate || 0,
        monthlyCap: data.monthlyCap,
        channelId: data.channelId,
        startDate: data.startDate,
        endDate: data.endDate,
      };
    }
  },

  async getCalendar(walletId: string, yearMonth = '2026-09'): Promise<CalendarSummary> {
    try {
      const res = await fetch(`${BASE_URL}/transactions/calendar/${walletId}?yearMonth=${yearMonth}`);
      if (!res.ok) throw new Error();
      return await res.json();
    } catch {
      // 離線預設展示數據
      return {
        yearMonth,
        totalMonthSpent: 12450,
        totalMonthCashback: 412,
        daily: {
          '2026-09-02': { totalSpent: 350, totalCashback: 12, count: 2 },
          '2026-09-08': { totalSpent: 1200, totalCashback: 45, count: 1 },
          '2026-09-15': { totalSpent: 4200, totalCashback: 160, count: 3 },
          '2026-09-22': { totalSpent: 850, totalCashback: 28, count: 1 },
          '2026-09-28': { totalSpent: 2600, totalCashback: 98, count: 2 },
        },
        channelBreakdown: [
          { name: '大型網購 (蝦皮/momo)', amount: 5400, percentage: 43 },
          { name: '外送平台 (UberEats)', amount: 3200, percentage: 26 },
          { name: '餐廳餐飲', amount: 2450, percentage: 20 },
          { name: '超商便利商店', amount: 1400, percentage: 11 },
        ],
        transactions: [
          {
            id: 'tx-mock-1',
            originalAmount: 2600,
            cashbackAmount: 98,
            netAmount: 2502,
            transactionDate: '2026-09-28T10:30:00Z',
            cycleKey: '2026-10-15',
            paymentSnapshot: 'LINE Pay (台新黑狗卡)',
            channelSnapshot: '大型網購 (蝦皮/momo)',
            note: '購入旅行相機配件',
            wallets: [{ walletId, isPrimary: true }],
          },
        ],
      };
    }
  },

  async createTransaction(payload: any): Promise<TransactionRecord> {
    const res = await fetch(`${BASE_URL}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: '記帳失敗' }));
      throw new Error(err.message || '記帳失敗');
    }
    return await res.json();
  },
};
