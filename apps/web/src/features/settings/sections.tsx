import { lazy, Suspense, type ComponentType } from 'react';
import { isNative } from '../../platform/native-plugins.js';
import { Bell, Info, Palette, ReceiptText, ShieldCheck, Sparkles, UserRound, type LucideIcon } from '../../shared/ui/icons.js';
import type { DataSource } from '../../stores/session.js';
import { AccountSecurityPanel } from '../account-security/AccountSecurityPanel.js';
import { AgentsPanel } from '../agents/AgentsPanel.js';
import { AppLockPanel } from '../app-lock/AppLockPanel.js';
import { ConnectionPanel } from '../connection/ConnectionPanel.js';
import { NearbyPanel } from '../nearby/NearbyPanel.js';
import { AboutPanel } from './AboutPanel.js';
import { AppearancePanel } from './AppearancePanel.js';
import { CardSecretsPanel } from './CardSecretsPanel.js';
import { PaymentToolsPanel } from './PaymentToolsPanel.js';
import { ProfilePanel } from './ProfilePanel.js';
import { SignOutPanel } from './SignOutPanel.js';

const PaymentNotificationsPanel = lazy(() => import('../payment-notifications/PaymentNotificationsPanel.js'));

export interface SettingsSection {
  id: string;
  label: string;
  summary: string;
  icon: LucideIcon;
  Content: ComponentType;
}

export function listSections(source: DataSource): SettingsSection[] {
  const isServer = source === 'server';
  const protections = [isServer && '兩步驟驗證、Passkey', isNative && 'App 鎖、截圖', '卡片資料'].filter(Boolean);
  return [
    {
      id: 'account',
      label: '帳號',
      summary: '顯示名稱、資料存放位置、登出',
      icon: UserRound,
      Content: () => (
        <>
          <ProfilePanel />
          <ConnectionPanel />
          <SignOutPanel />
        </>
      ),
    },
    {
      id: 'security',
      label: '安全與隱私',
      summary: protections.join('、'),
      icon: ShieldCheck,
      Content: () => (
        <>
          <AccountSecurityPanel />
          <AppLockPanel />
          <CardSecretsPanel />
        </>
      ),
    },
    {
      id: 'recording',
      label: '記帳',
      summary: '自訂付款方式、位置推薦',
      icon: ReceiptText,
      Content: () => (
        <>
          <PaymentToolsPanel />
          <NearbyPanel />
        </>
      ),
    },
    {
      id: 'notifications',
      label: '付款通知',
      summary: '收到通知時詢問要不要記錄',
      icon: Bell,
      Content: () => (
        <Suspense>
          <PaymentNotificationsPanel />
        </Suspense>
      ),
    },
    { id: 'appearance', label: '外觀', summary: '主題、動畫', icon: Palette, Content: AppearancePanel },
    ...(isServer && !isNative
      ? [{ id: 'ai', label: 'AI 助理', summary: '讓 AI 查帳和設定卡片回饋', icon: Sparkles, Content: AgentsPanel }]
      : []),
    { id: 'about', label: '關於', summary: isNative ? '版本、檢查更新、條款' : '版本、下載 Android App、條款', icon: Info, Content: AboutPanel },
  ];
}
