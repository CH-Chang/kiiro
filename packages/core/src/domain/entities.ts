import type { IsoDate } from './calendar.js';
import type { Region, RewardCard, RewardLine } from './rewards.js';

export interface User {
  id: string;
  googleSubject: string | null;
  email: string;
  name: string;
  photoUrl: string | null;
}

export type LedgerRole = 'owner' | 'editor' | 'viewer';

export interface Ledger {
  id: string;
  name: string;
  shared: boolean;
  statementDay: number | null;
  closings: IsoDate[];
  ignoreRewards: boolean;
  ignoredRules: string[];
  inviteCode: string | null;
}

export interface Membership {
  id: string;
  ledgerId: string;
  userId: string;
  role: LedgerRole;
  accepted: boolean;
}

export type CardKind = 'card' | 'account';

export interface Card extends RewardCard {
  id: string;
  userId: string;
  kind: CardKind;
  catalogId: string | null;
  bankCode: string;
  bankName: string;
  name: string;
  imageUrl: string | null;
  note: string;
  overseasFeeRate: number;
  archived: boolean;
  owned: boolean;
  postingDays: number;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  icon: string;
  color: string;
  parentId: string | null;
}

export interface Channel {
  id: string;
  userId: string;
  categoryId: string;
  name: string;
  region: Region | null;
}

export interface PaymentTool {
  id: string;
  userId: string;
  name: string;
  needsCard: boolean;
}

export interface Transaction {
  id: string;
  userId: string;
  cardId: string | null;
  paymentToolId: string;
  channelId: string | null;
  categoryId: string | null;
  channelName: string;
  paymentName: string;
  amount: number;
  overseas: boolean;
  fee: number;
  date: IsoDate;
  postedOn: IsoDate | null;
  note: string;
  rewards: RewardLine[];
  createdAt: string;
}

export interface Posting {
  id: string;
  ledgerId: string;
  transactionId: string;
  date: IsoDate;
}

export const membershipId = (ledgerId: string, userId: string) => `${ledgerId}:${userId}`;
export const postingId = (ledgerId: string, transactionId: string) => `${ledgerId}:${transactionId}`;
export const ignoredRuleKey = (cardId: string, ruleId: string) => `${cardId}:${ruleId}`;
export const ignoredCardKey = (cardId: string) => `${cardId}:*`;
