import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 60000,
  expect: {
    timeout: 10000,
  },
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    headless: false, // 依使用者嚴格要求：不要開啟 headless，彈出瀏覽器以供肉眼確認
    launchOptions: {
      slowMo: 600, // 每一步操作延遲 600ms，清晰展示視覺互動與動畫
    },
    viewport: { width: 430, height: 932 }, // iPhone 16 Pro 擬真視窗大小
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'Chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 430, height: 932 },
        headless: false,
      },
    },
  ],
  webServer: [
    {
      command: 'pnpm --filter @kiiro/api dev',
      url: 'http://localhost:3001/api/wallets',
      reuseExistingServer: true,
      timeout: 30000,
    },
    {
      command: 'pnpm --filter @kiiro/web dev',
      url: 'http://localhost:5173',
      reuseExistingServer: true,
      timeout: 30000,
    },
  ],
});
