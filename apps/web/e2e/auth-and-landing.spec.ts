import { test, expect } from '@playwright/test';

test.describe('KIIRO E2E 測試流程 - Landing Page 與登入驗證', () => {
  test.beforeEach(async ({ page }) => {
    // 確保每項測試前清除登入暫存狀態，嚴格從 Landing Page 開始
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('1. 應正確呈現未登入 Landing Page 與極簡 Slogan', async ({ page }) => {
    // 檢查 Logo
    await expect(page.locator('text=KIIRO')).toBeVisible();

    // 檢查嚴格 Slogan
    const sloganLocator = page.locator('h1');
    await expect(sloganLocator).toContainText('留白生活，');
    await expect(sloganLocator).toContainText('螢光標記。');

    // 檢查 Google 登入按鈕
    const loginButton = page.getByRole('button', { name: /使用 Google 帳號開始/i });
    await expect(loginButton).toBeVisible();

    // 確保尚未登入時不應出現底層主導覽列
    await expect(page.getByRole('navigation')).not.toBeVisible();
  });

  test('2. 點擊登入按鈕後應平滑進入日曆主頁與各導覽模組', async ({ page }) => {
    // 點擊 Google 登入按鈕
    const loginButton = page.getByRole('button', { name: /使用 Google 帳號開始/i });
    await loginButton.click();

    // 驗證進入登入後畫面
    // 1. 頂部 Header
    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('header')).toContainText('KIIRO');

    // 2. 底部 6 大功能導覽列
    const nav = page.locator('nav');
    await expect(nav).toBeVisible();
    await expect(nav).toContainText('日曆');
    await expect(nav).toContainText('卡夾');
    await expect(nav).toContainText('通路');
    await expect(nav).toContainText('帳本');
    await expect(nav).toContainText('設定');

    // 3. 日曆記帳主頁看板數據
    await expect(page.locator('text=本月累計支出')).toBeVisible();
    await expect(page.locator('text=已獲回饋')).toBeVisible();

    // 4. 日曆網格與星期抬頭 (使用精確匹配)
    await expect(page.getByText('日', { exact: true })).toBeVisible();
    await expect(page.getByText('一', { exact: true })).toBeVisible();
    await expect(page.getByText('六', { exact: true })).toBeVisible();

    // 5. 支出明細區塊
    await expect(page.locator('text=支出明細')).toBeVisible();
  });

  test('3. 進入偏好設定頁並可正常登出回到 Landing Page', async ({ page }) => {
    // 先登入
    const loginButton = page.getByRole('button', { name: /使用 Google 帳號開始/i });
    await loginButton.click();

    // 點擊底部導覽列「設定」
    const settingsTab = page.locator('nav button', { hasText: '設定' });
    await settingsTab.click();

    // 驗證進入偏好設定頁，確認絕無技術性字眼
    await expect(page.locator('h2', { hasText: '偏好設定' })).toBeVisible();
    await expect(page.locator('text=外觀視覺')).toBeVisible();
    await expect(page.locator('text=帳戶資訊')).toBeVisible();

    // 點擊登出
    const logoutBtn = page.getByRole('button', { name: /登出此帳號/i });
    await expect(logoutBtn).toBeVisible();
    await logoutBtn.click();

    // 驗證返回未登入 Landing Page
    await expect(page.locator('h1')).toContainText('留白生活，');
    await expect(page.locator('h1')).toContainText('螢光標記。');
    await expect(page.getByRole('button', { name: /使用 Google 帳號開始/i })).toBeVisible();
  });
});
