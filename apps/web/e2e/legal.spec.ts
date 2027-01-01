import { expect, test as visitor } from '@playwright/test';
import { fakeGoogle } from './fake-google.js';
import { openSettings, test } from './helpers.js';

visitor('shows the terms and the privacy notice before signing in', async ({ page }) => {
  await fakeGoogle(page, 'visitor');
  await page.goto('/');
  for (const name of ['使用者條款', '隱私權聲明']) {
    await page.getByRole('button', { name }).click();
    const dialog = page.getByRole('dialog', { name });
    await expect(dialog.getByText('生效日期')).toBeVisible();
    await dialog.getByRole('button', { name: '關閉' }).click();
  }
  await page.goto('/privacy');
  await expect(page.getByRole('heading', { name: '隱私權聲明', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Google Drive' })).toBeVisible();
});

test('keeps the terms and the privacy notice in settings', async ({ page }) => {
  await openSettings(page, '關於');
  await expect(page.getByText('#比特反轉計畫')).toBeVisible();
  await page.getByRole('button', { name: '隱私權聲明' }).click();
  await expect(page.getByRole('dialog', { name: '隱私權聲明' })).toContainText('只留在你裝置上的資料');
});
