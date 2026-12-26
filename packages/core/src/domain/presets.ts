import type { CardKind, PaymentTool } from './entities.js';

export const paymentTools = [
  { id: 'line-pay', name: 'LINE Pay', needsCard: true },
  { id: 'jkopay', name: '街口支付', needsCard: true },
  { id: 'apple-pay', name: 'Apple Pay', needsCard: true },
  { id: 'google-pay', name: 'Google Pay', needsCard: true },
  { id: 'px-pay', name: '全支付', needsCard: true },
  { id: 'easy-wallet', name: '悠遊付', needsCard: true },
  { id: 'plus-pay', name: '全盈+PAY', needsCard: true },
  { id: 'icash-pay', name: 'icash Pay', needsCard: true },
  { id: 'samsung-pay', name: 'Samsung Pay', needsCard: true },
  { id: 'taiwan-pay', name: '台灣Pay', needsCard: true },
  { id: 'ipass-money', name: 'iPASS MONEY', needsCard: true },
  { id: 'line-pay-money', name: 'LINE Pay Money', needsCard: false },
  { id: 'pi-wallet', name: 'Pi 拍錢包', needsCard: true },
  { id: 'wow-pay', name: '瘋Pay', needsCard: true },
  { id: 'physical-card', name: '實體信用卡', needsCard: true },
  { id: 'online-card', name: '網路刷卡', needsCard: true },
  { id: 'cash', name: '現金', needsCard: false },
] as const;

const cardOnly = new Set(['apple-pay', 'google-pay', 'samsung-pay', 'wow-pay', 'physical-card', 'online-card']);

export function sourcesOf({ id, needsCard }: Pick<PaymentTool, 'id' | 'needsCard'>): CardKind[] {
  if (id === 'line-pay-money') return ['account'];
  if (!needsCard) return [];
  return cardOnly.has(id) ? ['card'] : ['card', 'account'];
}

export const presetCategories = [
  { id: 'dining', name: '餐飲美食', icon: 'utensils', color: 'amber' },
  { id: 'shopping', name: '購物百貨', icon: 'shopping-bag', color: 'indigo' },
  { id: 'transport', name: '交通出行', icon: 'train', color: 'sky' },
  { id: 'entertainment', name: '休閒娛樂', icon: 'film', color: 'purple' },
  { id: 'digital', name: '數位生活', icon: 'smartphone', color: 'blue' },
  { id: 'health', name: '美妝保健', icon: 'heart-pulse', color: 'rose' },
  { id: 'general', name: '日常綜合', icon: 'tag', color: 'stone' },
] as const;

export const fallbackCategoryId = 'general';
