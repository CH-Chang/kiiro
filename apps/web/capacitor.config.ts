import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.kiiro.ledger',
  appName: 'KIIRO',
  webDir: 'dist',
  android: { adjustMarginsForEdgeToEdge: 'auto' },
  plugins: { Keyboard: { resizeOnFullScreen: true } },
};

export default config;
