import { WalletType, WalletRole, PaymentToolCode } from './enums.js';

export interface UserDto {
  id: string;
  firebaseUid: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  defaultWalletId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WalletDto {
  id: string;
  name: string;
  type: WalletType;
  ownerId: string;
  inviteCode?: string;
  memberCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface WalletMemberDto {
  id: string;
  walletId: string;
  userId: string;
  role: WalletRole;
  displayName?: string;
  joinedAt: string;
}

export interface ChannelDto {
  id: string;
  code: string;
  name: string;
  isSystem: boolean;
}

export interface PaymentToolDto {
  id: string;
  code: PaymentToolCode;
  name: string;
  requiresFundingCard: boolean;
}

export interface PaymentMethodDto {
  id: string;
  userId: string;
  bankName: string;
  cardName: string;
  cardLastFour?: string;
  billingStatementDay: number;
  defaultCashbackRate: number;
  createdAt: string;
  updatedAt: string;
}

export interface CashbackRuleDto {
  id: string;
  paymentMethodId: string;
  paymentToolId?: string;
  channelId?: string;
  campaignName: string;
  rate: number;
  maxCashback?: number;
  startDate: string;
  endDate: string;
  createdAt: string;
}

export interface TransactionDto {
  id: string;
  userId: string;
  userName?: string;
  paymentToolId: string;
  paymentToolName?: string;
  paymentMethodId?: string;
  paymentMethodName?: string;
  channelId: string;
  channelName?: string;
  appliedRuleId?: string;
  originalAmount: number;
  cashbackAmount: number;
  netAmount: number;
  transactionDate: string;
  cycleKey: string;
  note?: string;
  walletIds: string[];
  createdAt: string;
}
