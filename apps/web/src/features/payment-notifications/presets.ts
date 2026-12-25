import type { PaymentPatterns, PaymentRule } from '../../platform/native-plugins.js';
import presets from './presets.json';

export const defaultPatterns: PaymentPatterns = presets.patterns;

export const presetApps = presets.apps.map(({ name, packageName }) => ({ name, packageName }));

export const presetRules: PaymentRule[] = presets.apps.map((app) => ({
  ...defaultPatterns,
  ...app,
  paymentToolId: 'line-pay',
  enabled: false,
}));
