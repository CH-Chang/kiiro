import { parseIsoDate, type IsoDate, type RewardPeriod, type Rounding } from '@kiiro/domain';
import type { Card } from './entities.js';
import { DomainError } from './errors.js';

export const roundings = ['round', 'floor', 'round-statement', 'floor-statement'] as const satisfies readonly Rounding[];

const invalid = (message: string) => new DomainError('invalid', message);

export function requireText(value: unknown, label: string, max: number): string {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) throw invalid(`${label}不可為空`);
  if (text.length > max) throw invalid(`${label}不可超過 ${max} 個字`);
  return text;
}

export function optionalText(value: unknown, label: string, max: number): string {
  return value === undefined || value === null || value === '' ? '' : requireText(value, label, max);
}

export function requireDate(value: unknown, label = '日期'): IsoDate {
  try {
    parseIsoDate(value as string);
    return value as IsoDate;
  } catch {
    throw invalid(`${label}格式不正確`);
  }
}

export function requireAmount(value: unknown, label = '金額'): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value > 1e9) {
    throw invalid(`${label}必須大於 0`);
  }
  return Math.round(value * 100) / 100;
}

export function requireStatementDay(value: unknown): number {
  if (!Number.isInteger(value) || (value as number) < 1 || (value as number) > 31) {
    throw invalid('結帳日必須介於 1 到 31');
  }
  return value as number;
}

export function requirePostingDays(value: unknown): number {
  if (!Number.isInteger(value) || (value as number) < 0 || (value as number) > 60) throw invalid('入帳天數必須介於 0 到 60');
  return value as number;
}

export function requireEmail(value: unknown): string {
  const email = requireText(value, 'Email', 255).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw invalid('Email 格式不正確');
  return email;
}

export function optionalImage(value: string | null): string | null {
  if (!value) return null;
  const allowed = /^https:\/\//.test(value)
    ? value.length <= 2048
    : /^data:image\/(webp|png|jpeg);base64,/.test(value) && value.length <= 45_000;
  if (!allowed) throw invalid('圖片格式不支援或檔案過大');
  return value;
}

const periods: RewardPeriod[] = ['statement', 'month', 'campaign'];

export function requireFeeRate(value: unknown): number {
  if (typeof value !== 'number' || !(value >= 0 && value <= 20)) throw invalid('海外手續費必須介於 0 到 20%');
  return value;
}

export function validateRewards(card: Pick<Card, 'rules' | 'caps' | 'planSwitches' | 'rounding' | 'planPolicy'>) {
  if (!roundings.includes(card.rounding)) throw invalid('尾數計算方式不正確');
  if (!['daily', 'month-end'].includes(card.planPolicy)) throw invalid('方案認定方式不正確');

  const capIds = new Set(card.caps.map((cap) => cap.id));
  if (capIds.size !== card.caps.length) throw invalid('回饋上限重複');
  for (const cap of card.caps) {
    requireAmount(cap.limit, '回饋上限');
    if (!periods.includes(cap.period)) throw invalid('上限週期不正確');
    if (!['reward', 'spend'].includes(cap.basis)) throw invalid('上限計算方式不正確');
  }
  if (new Set(card.rules.map((rule) => rule.id)).size !== card.rules.length) throw invalid('回饋規則重複');
  for (const rule of card.rules) {
    requireText(rule.name, '活動名稱', 100);
    requireText(rule.stackGroup, '疊加群組', 50);
    if (!Number.isFinite(rule.rate) || rule.rate < 0 || rule.rate > 100) throw invalid('回饋率必須介於 0 到 100');
    if (!['cash', 'point', 'mile'].includes(rule.unit)) throw invalid('回饋類型不正確');
    requireAmount(rule.unitValue, '每單位價值');
    if (rule.spendTarget) {
      const { amount, count, minPurchase, period } = rule.spendTarget;
      if (amount || !count) requireAmount(amount, '累積消費門檻');
      if (count !== undefined && (!Number.isInteger(count) || count < 1 || count > 1000)) throw invalid('筆數門檻必須介於 1 到 1000');
      if (minPurchase !== undefined) requireAmount(minPurchase, '每筆金額');
      if (period === 'campaign' && !rule.startDate) throw invalid('累積整個活動期間時,請設定活動開始日');
      if (!periods.includes(period)) throw invalid('累積消費週期不正確');
    }
    if (rule.requirement && !periods.includes(rule.requirement.period)) throw invalid('達成條件週期不正確');
    if (rule.requirement?.url && !/^https?:\/\/\S{1,500}$/.test(rule.requirement.url)) throw invalid('登錄網址格式不正確');
    if (rule.match.weekdays?.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) throw invalid('星期不正確');
    if (rule.capId && !capIds.has(rule.capId)) throw invalid('找不到規則使用的回饋上限');
    if (rule.startDate) requireDate(rule.startDate, '開始日');
    if (rule.endDate) requireDate(rule.endDate, '結束日');
    if (rule.startDate && rule.endDate && rule.startDate > rule.endDate) throw invalid('結束日不可早於開始日');
  }
  for (const change of card.planSwitches) requireDate(change.from, '方案切換日');
}
