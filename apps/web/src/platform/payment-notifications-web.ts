import { compilePatterns, matchPayment } from '../features/payment-notifications/match-payment.js';
import { presetApps } from '../features/payment-notifications/presets.js';
import type { PaymentNotificationsPlugin, PaymentRule } from './native-plugins.js';

const key = 'kiiro-payment-rules';

export const webPaymentNotifications: Omit<PaymentNotificationsPlugin, 'addListener'> = {
  takePending: async () => ({}),
  status: async () => ({ listening: false, canPrompt: false }),
  openListenerSettings: async () => {},
  allowPrompts: async () => {},
  async getRules() {
    const saved = localStorage.getItem(key);
    return saved ? { rules: JSON.parse(saved) as PaymentRule[] } : {};
  },
  async setRules({ rules }) {
    rules.forEach(compilePatterns);
    localStorage.setItem(key, JSON.stringify(rules));
  },
  match: async ({ text, ...patterns }) => matchPayment(patterns, text),
  samples: async () => ({ samples: [] }),
  apps: async () => ({ apps: presetApps }),
};
