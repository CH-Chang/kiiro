import { test, expect } from '@playwright/test';

test.describe('KIIRO 核心業務流程與真實 API 串接 E2E 測試', () => {
  test.beforeEach(async ({ page }) => {
    // 確保以未登入狀態進入 Landing Page
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // 點擊 Google 登入
    const loginButton = page.getByRole('button', { name: /使用 Google 帳號開始/i });
    await expect(loginButton).toBeVisible();
    await loginButton.click();

    // 驗證已成功進入主畫面
    await expect(page.locator('header')).toBeVisible();
  });

  test('1. 日曆主頁應成功自後端載入真實帳本與月度看板數據', async ({ page }) => {
    // 驗證帳本切換選單顯示預設個人帳本
    await expect(page.locator('header')).toContainText('日常個人帳本');

    // 驗證支出看板已載入後端真實資料
    await expect(page.locator('text=本月累計支出')).toBeVisible();
    await expect(page.locator('text=已獲回饋')).toBeVisible();

    // 驗證存在支出金額 (包含千分位 NT$)
    const spentText = page.locator('text=本月累計支出').locator('..').locator('.font-mono');
    await expect(spentText).toBeVisible();
  });

  test('2. 卡夾頁面應能展示後端卡片、展開回饋活動並新增卡片', async ({ page }) => {
    // 點擊底部導覽列「卡夾」
    await page.locator('nav button', { hasText: '卡夾' }).click();

    // 驗證頁面標題
    await expect(page.locator('h2', { hasText: '卡夾管理' })).toBeVisible();

    // 驗證後端種子卡片「黑狗卡」存在
    await expect(page.locator('text=黑狗卡 (@GoGo)').first()).toBeVisible();
    await expect(page.locator('text=台新銀行').first()).toBeVisible();

    // 點擊卡片展開檢視回饋規則
    await page.locator('text=黑狗卡 (@GoGo)').first().click();
    await expect(page.locator('text=黑狗卡 (@GoGo) 回饋與檔期活動')).toBeVisible();
    await expect(page.locator('text=行動支付精選加碼 3.3%')).toBeVisible();

    // 點擊「新增卡片」按鈕
    await page.getByRole('button', { name: /新增卡片/i }).click();

    // 填寫新增卡片表單
    await page.locator('input[placeholder*="台新銀行"]').fill('玉山銀行');
    await page.locator('input[placeholder*="黑狗卡"]').fill('Unicard');
    await page.locator('input[placeholder="8888"]').fill('6688');

    // 提交表單 (點擊「儲存卡片」)
    await page.getByRole('button', { name: '儲存卡片' }).click();

    // 驗證新增的卡片即時出現在卡夾中
    await expect(page.locator('text=玉山銀行').first()).toBeVisible();
    await expect(page.locator('text=Unicard').first()).toBeVisible();
  });

  test('3. 通路頁面應能讀取 6 大預設通路並支援新增自訂通路', async ({ page }) => {
    // 點擊底部導覽列「通路」
    await page.locator('nav button', { hasText: '通路' }).click();

    // 驗證標題
    await expect(page.locator('h2', { hasText: '通路管理' })).toBeVisible();

    // 驗證後端 6 大預設通路存在
    await expect(page.getByText('一般實體消費').first()).toBeVisible();
    await expect(page.getByText('超商便利商店').first()).toBeVisible();
    await expect(page.getByText('大型網購 (蝦皮/momo/PChome)').first()).toBeVisible();

    // 點擊「新增通路」按鈕
    await page.getByRole('button', { name: /新增通路/i }).click();

    // 填寫通路名稱
    await page.locator('input[placeholder*="全聯福利中心"]').fill('健身運動俱樂部');

    // 提交 (點擊「儲存通路」)
    await page.getByRole('button', { name: '儲存通路' }).click();

    // 驗證自訂通路標籤與名稱出現
    await expect(page.locator('text=健身運動俱樂部').first()).toBeVisible();
    await expect(page.locator('text=自訂').first()).toBeVisible();
  });

  test('4. 帳本頁面應能讀取既有帳本並支援建立新帳本', async ({ page }) => {
    // 點擊底部導覽列「帳本」
    await page.locator('nav button', { hasText: '帳本' }).click();

    // 驗證標題
    await expect(page.locator('h2', { hasText: '帳本管理' })).toBeVisible();

    // 驗證現有個人帳本與專案帳本標題
    await expect(page.getByRole('heading', { name: '日常個人帳本' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '香港旅行專案' })).toBeVisible();

    // 點擊「新建帳本」按鈕
    await page.getByRole('button', { name: '新建帳本' }).click();

    // 填寫帳本名稱
    await page.locator('input[placeholder*="香港五日遊"]').fill('京都秋季賞楓行');

    // 提交 (點擊「建立帳本」)
    await page.getByRole('button', { name: '建立帳本' }).click();

    // 驗證新帳本出現在清單中
    await expect(page.getByRole('heading', { name: '京都秋季賞楓行' }).first()).toBeVisible();
  });

  test('5. 完整記帳流程：雙層支付選擇、多帳本勾選、送出並更新日曆', async ({ page }) => {
    // 點擊底層中央黃色記帳按鈕 (+)
    const recordBtn = page.getByTitle('快速記帳');
    await expect(recordBtn).toBeVisible();
    await recordBtn.click();

    // 驗證進入記帳頁面
    await expect(page.getByRole('button', { name: '完成記帳' })).toBeVisible();

    // 填寫金額 1500
    const amountInput = page.locator('input[type="number"]');
    await amountInput.fill('1500');

    // 驗證並勾選多帳本歸屬 (點擊「香港旅行專案」按鈕加入勾選)
    const hkWalletOption = page.locator('button', { hasText: '香港旅行專案' });
    await hkWalletOption.click();

    // 填寫備註
    const noteInput = page.locator('input[placeholder*="行李托運費"]');
    await noteInput.fill('E2E測試買相機記憶卡');

    // 點擊「完成記帳」按鈕
    const submitBtn = page.getByRole('button', { name: '完成記帳' });
    await submitBtn.click();

    // 記帳成功後應自動返回日曆主頁
    await expect(page.locator('text=本月累計支出')).toBeVisible();

    // 驗證日曆頁面出現新記帳的備註與金額
    await expect(page.locator('text=E2E測試買相機記憶卡').first()).toBeVisible();
    await expect(page.locator('text=NT$ 1,500').first()).toBeVisible();
  });
});
