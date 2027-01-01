import { expect, test as visitor, type Page } from '@playwright/test';
import { fakeGoogle } from './fake-google.js';
import { openSettings, test } from './helpers.js';

const expectDownloadLink = (page: Page) =>
  expect(page.getByRole('link', { name: '下載 Android App', exact: true })).toHaveAttribute(
    'href',
    'https://github.com/CH-Chang/kiiro/releases/latest',
  );

visitor('links to the Android app before signing in', async ({ page }) => {
  await fakeGoogle(page, 'visitor');
  await page.goto('/');
  await expect(page.getByRole('button', { name: '連接 Google Drive' })).toBeVisible();
  await expectDownloadLink(page);
});

visitor('links to the Android app before choosing a connection', async ({ page }) => {
  await fakeGoogle(page, 'visitor');
  await page.goto('http://localhost:4174/kiiro/');
  await expect(page.getByRole('heading', { name: /帳要記在哪裡/ })).toBeVisible();
  await expectDownloadLink(page);
});

test('links to the Android app in settings', async ({ page }) => {
  await openSettings(page, '關於');
  await expectDownloadLink(page);
});
