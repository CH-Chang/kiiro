import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';

interface SecureStoragePlugin {
  get(options: { key: string }): Promise<{ value: string | null }>;
  set(options: { key: string; value: string }): Promise<void>;
  remove(options: { key: string }): Promise<void>;
  clear(options: { prefix: string }): Promise<void>;
}

interface GoogleAuthPlugin {
  signIn(options: { clientId: string }): Promise<{ credential: string }>;
  authorizeDrive(options: { interactive: boolean; rejectedToken?: string }): Promise<{ accessToken: string }>;
  signOut(): Promise<void>;
}

interface PasskeyPlugin {
  create(options: { options: string }): Promise<{ response: string }>;
  get(options: { options: string }): Promise<{ response: string }>;
}

interface QrScannerPlugin {
  scan(): Promise<{ text?: string }>;
}

export interface LockSettings {
  enabled: boolean;
  allowScreenshots: boolean;
}

interface AppInterfacePlugin {
  useNative(): Promise<void>;
  getLock(): Promise<{ lock?: LockSettings }>;
  setLock(lock: LockSettings): Promise<void>;
}

export interface PaymentPatterns {
  includePattern: string;
  excludePattern: string;
  amountPattern: string;
  itemPattern: string;
}

export type PaymentMatch =
  | { status: 'matched'; amount: number; item: string }
  | { status: 'not-included' | 'excluded' | 'no-amount' };

export interface PaymentRule extends PaymentPatterns {
  id: string;
  name: string;
  packageName: string;
  paymentToolId: string;
  enabled: boolean;
}

export interface DetectedPayment {
  amount: number;
  item: string;
  text: string;
  paymentToolId: string;
  postedAt: number;
}

export interface PaymentNotificationsPlugin {
  addListener(event: 'payment', listener: (payment: DetectedPayment) => void): Promise<PluginListenerHandle>;
  takePending(): Promise<{ payment?: DetectedPayment }>;
  status(): Promise<{ listening: boolean; canPrompt: boolean }>;
  openListenerSettings(): Promise<void>;
  allowPrompts(options?: { openSettings: boolean }): Promise<void>;
  getRules(): Promise<{ rules?: PaymentRule[] }>;
  setRules(options: { rules: PaymentRule[] }): Promise<void>;
  match(options: PaymentPatterns & { text: string }): Promise<PaymentMatch>;
  samples(): Promise<{ samples: { packageName: string; text: string }[] }>;
  apps(): Promise<{ apps: { packageName: string; name: string }[] }>;
}

export interface AppUpdateProgress {
  received: number;
  total: number;
}

export interface AppUpdatePlugin {
  install(options: { url: string }): Promise<void>;
  addListener(event: 'progress', listener: (progress: AppUpdateProgress) => void): Promise<PluginListenerHandle>;
}

export const isNative = Capacitor.isNativePlatform();
export const SecureStorage = registerPlugin<SecureStoragePlugin>('SecureStorage');
export const GoogleAuth = registerPlugin<GoogleAuthPlugin>('GoogleAuth');
export const Passkey = registerPlugin<PasskeyPlugin>('Passkey');
export const QrScanner = registerPlugin<QrScannerPlugin>('QrScanner');
export const AppInterface = registerPlugin<AppInterfacePlugin>('AppInterface');
export const AppUpdate = registerPlugin<AppUpdatePlugin>('AppUpdate');
export const PaymentNotifications = registerPlugin<PaymentNotificationsPlugin>('PaymentNotifications', {
  web: () => import('./payment-notifications-web.js').then((module) => module.webPaymentNotifications),
});
