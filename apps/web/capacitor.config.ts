import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.kiiro.ledger',
  appName: 'KIIRO',
  webDir: 'dist',
  plugins: { LocalNotifications: { smallIcon: 'ic_payment' } },
};

export default config;
