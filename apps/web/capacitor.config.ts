import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.kiiro.ledger',
  appName: 'KIIRO',
  webDir: 'dist',
  android: { adjustMarginsForEdgeToEdge: 'auto' },
};

export default config;
