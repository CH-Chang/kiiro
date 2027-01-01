import { expect } from '@playwright/test';
import { addCard, callApi, cardWithRule, joinCard, nav, thisMonthExpiry, openAs, pick, recordCash, test } from './helpers.js';

test('records, edits and deletes a purchase', async ({ page }) => {
  await recordCash(page, '120', '午餐');
  await page.getByRole('link', { name: '編輯 午餐' }).click();
  await expect(page.getByLabel('金額', { exact: true })).toHaveValue('120');
  await page.getByLabel('金額', { exact: true }).fill('150');
  await page.getByRole('button', { name: '儲存' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: '午餐' })).toContainText('$150');

  await page.getByRole('link', { name: '編輯 午餐' }).click();
  await page.getByRole('button', { name: '刪除' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '刪除' }).click();
  await expect(page.getByText('這天沒有支出')).toBeVisible();
});

test('previews a capped reward and saves the same amount', async ({ page }) => {
  const rejected: string[] = [];
  page.on('response', (response) => {
    if (response.status() >= 400) rejected.push(response.url());
  });
  await addCard(page, thisMonthExpiry());
  await page.getByRole('link', { name: '設定回饋規則' }).click();
  await page.getByRole('button', { name: '新增規則' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('活動名稱').fill('行動支付加碼');
  await dialog.getByLabel('回饋率 %').fill('5');
  await dialog.getByRole('button', { name: '任何方式' }).click();
  await dialog.getByRole('group', { name: '付款方式', exact: true }).getByText('LINE Pay').click();
  await dialog.getByRole('button', { name: '沒有上限' }).click();
  await pick(page, dialog.getByLabel('回饋上限'), '新的上限');
  await dialog.getByLabel('最多回饋').fill('30');
  await expect(dialog.getByRole('button', { name: '每月最多 30 元' })).toBeVisible();
  await dialog.getByRole('button', { name: '儲存' }).click();
  await nav(page, '卡片');
  await expect(page.getByText('0 / 30')).toBeVisible();

  await page.goto('/record');
  await page.getByLabel('金額', { exact: true }).fill('1000');
  await expect(page.getByText('省 30')).toBeVisible();
  await page.getByText('Apple Pay', { exact: true }).click();
  await expect(page.getByText('沒有符合的回饋規則')).toBeVisible();
  await page.getByText('LINE Pay', { exact: true }).click();
  await expect(page.getByText('$970')).toBeVisible();
  await page.getByRole('button', { name: '儲存' }).click();
  await expect(page.getByRole('heading', { name: /年.*月/ })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: '測試卡' }).last()).toContainText('省 30');

  await nav(page, '卡片');
  await expect(page.getByText('30 / 30')).toBeVisible();
  expect(rejected).toEqual([]);
});

test('keeps card secrets on the device and warns before expiry', async ({ page }) => {
  const bodies: string[] = [];
  page.on('request', (request) => bodies.push(request.postData() ?? ''));
  await addCard(page, thisMonthExpiry());
  await expect(page.getByText('•••• 3410')).toBeVisible();
  await page.reload();
  await expect(page.getByText('•••• 3410')).toBeVisible();
  await expect(page.getByText(/天後到期/)).toBeVisible();
  expect(bodies.join()).not.toContain('3410');
});

test('shares a ledger by invite code with a read-only member', async ({ page, browser }) => {
  await nav(page, '帳本');
  await page.getByRole('button', { name: '新增帳本' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('帳本名稱').fill('家庭');
  await dialog.getByLabel('和其他人共用').check();
  await dialog.getByRole('button', { name: '儲存' }).click();
  const code = await page.locator('code').innerText();

  const guestName = `guest${crypto.randomUUID().slice(0, 8)}`;
  const guest = await openAs(browser, guestName);
  await expect(page.getByRole('img', { name: '加入帳本的 QR Code' })).toBeVisible();
  await guest.goto(`/ledgers?invite=${code}`);
  await expect(guest.getByRole('dialog').getByLabel('邀請碼')).toHaveValue(code);
  await guest.getByRole('dialog').getByRole('button', { name: '加入' }).click();
  await expect(guest.getByRole('heading', { name: '家庭' })).toBeVisible();
  await expect(guest).toHaveURL('/ledgers');
  await expect(guest.locator('code')).toHaveCount(0);
  await recordCash(guest, '88', '點心');

  await page.reload();
  await pick(page, page.getByLabel(`${guestName} 的權限`), '只能查看');
  await expect(page.getByLabel(`${guestName} 的權限`)).toHaveText('只能查看');
  await nav(page, '日曆');
  await expect(page.getByText('點心')).toBeVisible();
  await guest.goto('/record');
  await expect(guest.getByRole('group', { name: '記到哪些帳本' }).getByText('家庭')).toHaveCount(0);
  await guest.context().close();
});

test('switching ledgers updates the open page', async ({ page }) => {
  await recordCash(page, '50', '個人支出');
  await expect(page.getByText('個人支出')).toBeVisible();
  await nav(page, '帳本');
  await page.getByRole('button', { name: '新增帳本' }).click();
  await page.getByRole('dialog').getByLabel('帳本名稱').fill('旅行');
  await page.getByRole('dialog').getByRole('button', { name: '儲存' }).click();
  await expect(page.getByRole('heading', { name: '旅行' })).toBeVisible();
  await nav(page, '日曆');
  await expect(page.getByText('這天沒有支出')).toBeVisible();
  await pick(page, page.getByLabel('目前帳本').filter({ visible: true }), '日常個人帳本');
  await expect(page.getByText('個人支出')).toBeVisible();
});

test('reports failures instead of showing empty data', async ({ page }) => {
  await page.route('**/api/cards/list', (route) => route.fulfill({ status: 400, json: { message: '測試錯誤' } }));
  await page.goto('/cards');
  await expect(page.getByText('測試錯誤')).toBeVisible();
  await page.unroute('**/api/cards/list');
  await page.getByRole('button', { name: '重試' }).click();
  await expect(page.getByText(/先設定卡片的回饋規則/)).toBeVisible();
});

test('dark mode persists and signing out clears the session', async ({ page }) => {
  await page.goto('/settings/appearance');
  await page.getByText('深色', { exact: true }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.goto('/settings/account');
  await page.getByRole('button', { name: '登出', exact: true }).click();
  await expect(page.getByRole('heading', { name: /留白生活/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: /留白生活/ })).toBeVisible();
});

test('keeps working when the device clock is wrong', async ({ page }) => {
  const statuses: number[] = [];
  page.on('response', (response) => {
    if (response.request().method() === 'POST') statuses.push(response.status());
  });
  await page.clock.setSystemTime(Date.now() - 3 * 60 * 60 * 1000);
  await page.reload();
  await expect(page.getByRole('button', { name: '今天' })).toBeVisible();
  await expect.poll(() => statuses).toContain(403);
  await nav(page, '帳本');
  await expect(page.getByText('日常個人帳本').filter({ visible: true }).first()).toBeVisible();
});

test('tests notification patterns in the browser', async ({ page }) => {
  await page.goto('/settings/notifications');
  await page.getByRole('button', { name: '編輯 LINE Pay', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('測試通知內容').fill('付款完成\n商店:街角超商\nNT$1,185');
  await expect(dialog.getByRole('status')).toContainText('$1,185');
  await expect(dialog.getByRole('status')).toContainText('街角超商');
  await dialog.getByLabel('排除正則').fill('街角');
  await expect(dialog.getByRole('status')).toContainText('符合排除正則');
  await dialog.getByLabel('金額正則').fill('(');
  await dialog.getByRole('button', { name: '儲存' }).click();
  await expect(dialog.getByText('金額正則格式不正確').first()).toBeVisible();
  await dialog.getByLabel('金額正則').fill('(\\d+)');
  await dialog.getByRole('button', { name: '儲存' }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await page.getByRole('button', { name: '編輯 LINE Pay', exact: true }).click();
  await expect(page.getByRole('dialog').getByLabel('排除正則')).toHaveValue('街角');
});

test('shows the report of a ledger by bank, card and payment tool', async ({ page }) => {
  await page.goto('/record');
  await page.getByLabel('金額', { exact: true }).fill('320');
  await page.getByText('現金', { exact: true }).click();
  await page.getByRole('button', { name: '儲存' }).click();
  await expect(page).toHaveURL(/\/calendar$/);
  await page.goto('/ledgers');
  await page.getByRole('link', { name: '查看報表' }).click();
  await expect(page).toHaveURL(/\/ledgers\/report$/);
  for (const name of ['依銀行', '依卡片', '依付款方式', '依類別']) {
    await expect(page.getByRole('heading', { name })).toBeVisible();
  }
});

test('records one purchase in several ledgers', async ({ page }) => {
  await callApi(page, 'ledgers/create', [{ name: '旅遊基金', shared: false, statementDay: null }]);
  await page.goto('/record');
  await page.getByLabel('金額', { exact: true }).fill('640');
  await page.getByLabel('備註').fill('車票');
  await page.getByText('現金', { exact: true }).click();
  await page.getByRole('group', { name: '記到哪些帳本' }).getByText('旅遊基金').click();
  await page.getByRole('button', { name: '儲存' }).click();
  const entry = page.getByRole('listitem').filter({ hasText: '車票' });
  await expect(entry).toBeVisible();
  await pick(page, page.getByLabel('目前帳本'), '旅遊基金');
  await expect(page.getByLabel('目前帳本')).toContainText('旅遊基金');
  await expect(entry).toContainText('$640');
});

test('suggests a visited store only when nearby', async ({ page, context }) => {
  const [{ id: categoryId }] = await callApi(page, 'channels/listCategories', []);
  const { id: channelId } = await callApi(page, 'channels/save', [{ name: '轉角咖啡', categoryId }]);
  const shop = { latitude: 25.04, longitude: 121.56 };
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ ...shop, accuracy: 20 });
  await page.goto('/settings/recording');
  await page.getByLabel('用位置推薦').click();
  await expect(page.getByLabel('用位置推薦')).toBeChecked();
  await page.evaluate(
    ([visit]) => {
      const key = 'kiiro:preferences';
      const saved = JSON.parse(localStorage.getItem(key)!);
      saved.state.visits = [visit, visit];
      localStorage.setItem(key, JSON.stringify(saved));
    },
    [{ ...shop, channelId, at: Date.now() }],
  );
  await page.goto('/calendar');
  const prompt = page.getByRole('complementary', { name: '記帳建議' });
  await expect(prompt).toContainText('轉角咖啡');
  await context.setGeolocation({ latitude: 25.06, longitude: 121.56, accuracy: 20 });
  await page.reload();
  await expect(page.getByRole('button', { name: '今天' })).toBeVisible();
  await expect(prompt).toBeHidden();
  await context.setGeolocation({ ...shop, accuracy: 20 });
  await page.reload();
  await prompt.getByRole('button', { name: '記這筆' }).click();
  await expect(page.getByRole('radio', { name: '轉角咖啡' })).toBeChecked();
});

test('offers a habitual purchase once a day', async ({ page }) => {
  const [{ id: categoryId }] = await callApi(page, 'channels/listCategories', []);
  const { id: channelId } = await callApi(page, 'channels/save', [{ name: '轉角咖啡', categoryId }]);
  const habit = { channelId, channelName: '轉角咖啡', note: '拿鐵', amount: 85, cardId: null, paymentToolId: 'cash', days: 4 };
  await page.route('**/api/transactions/suggest', (route) => route.fulfill({ json: [habit] }));
  await page.reload();
  const prompt = page.getByRole('complementary', { name: '記帳建議' });
  await expect(prompt).toContainText('最近有 4 天');
  await prompt.getByRole('button', { name: '記這筆' }).click();
  await expect(page.getByLabel('金額', { exact: true })).toHaveValue('85');
  await expect(page.getByLabel('備註')).toHaveValue('拿鐵');
  await expect(page.getByRole('radio', { name: '轉角咖啡' })).toBeChecked();
  await page.goto('/calendar');
  await expect(page.getByRole('button', { name: '今天' })).toBeVisible();
  await expect(prompt).toBeHidden();
});

test('idle motion can be turned off', async ({ page }) => {
  const paper = page.locator('.drift');
  await expect(paper).toHaveCSS('display', 'block');
  await page.goto('/settings/appearance');
  await page.getByLabel('停下來時也有動畫').uncheck();
  await expect(paper).toHaveCSS('display', 'none');
  await page.reload();
  await expect(paper).toHaveCSS('display', 'none');
});

test('fits the viewport on every page', async ({ page }, { project }) => {
  await recordCash(page, '1234567', '很長的備註'.repeat(20));
  await addCard(page, thisMonthExpiry());
  const paths = ['/calendar', '/record', '/cards', '/cards/rules', '/ledgers', '/channels', '/settings', '/settings/security', '/settings/recording', '/settings/notifications', new URL(page.url()).pathname];
  for (const path of paths) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `test-results/screens/${project.name}${path.replace(/\/cards\/(?!rules).+/, '/card')}.png`, fullPage: true });
  }
});

test('custom select and date picker work from the keyboard', async ({ page }) => {
  await page.goto('/record');
  const date = page.getByRole('button', { name: '日期' });
  const before = await date.innerText();
  await date.press('Enter');
  const today = page.locator('[aria-current=date]');
  await expect(today).toBeFocused();
  await today.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await expect(date).not.toHaveText(before);

  await addCard(page, thisMonthExpiry());
  await page.getByRole('link', { name: '設定回饋規則' }).click();
  await page.getByRole('button', { name: '新增規則' }).click();
  await page.getByRole('button', { name: '和其他加碼取最高' }).click();
  const period = page.getByRole('dialog').getByLabel('和其他規則如何計算');
  await period.press('ArrowDown');
  await period.press('Home');
  await period.press('Enter');
  await expect(period).toHaveText('基本回饋');
  await period.evaluate(async (element) => {
    for (const key of ['ArrowDown', 'End', 'Enter']) {
      element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      await Promise.resolve();
    }
  });
  await expect(period).toHaveText('加碼,與其他回饋相加');
  await period.press('ArrowDown');
  await period.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(page.getByLabel('活動名稱')).toBeVisible();
});

test('unlocks a monthly requirement and recalculates saved purchases', async ({ page }) => {
  await page.goto('/settings/recording');
  await page.getByLabel('名稱', { exact: true }).fill('校園支付');
  await page.getByRole('button', { name: '新增', exact: true }).click();
  await expect(page.getByRole('button', { name: '刪除 校園支付' })).toBeVisible();

  await addCard(page, thisMonthExpiry());
  await page.getByRole('link', { name: '設定回饋規則' }).click();
  await page.getByRole('button', { name: '新增規則' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('活動名稱').fill('登錄加碼');
  await dialog.getByLabel('回饋率 %').fill('10');
  await expect(dialog.getByRole('listitem').filter({ hasText: '刷 1,000' })).toContainText('100 元');
  await dialog.getByRole('button', { name: '任何方式' }).click();
  await dialog.getByRole('group', { name: '付款方式', exact: true }).getByText('校園支付').click();
  await dialog.getByRole('button', { name: '登錄等條件' }).click();
  await pick(page, dialog.getByLabel('登錄、自動扣繳等條件'), '每月確認一次');
  await dialog.getByRole('button', { name: '儲存' }).click();
  await nav(page, '卡片');
  const met = page.getByRole('checkbox', { name: '每月條件已達成' });
  await expect(met).not.toBeChecked();
  const cardUrl = page.url();

  await page.goto('/record');
  await page.getByLabel('金額', { exact: true }).fill('1000');
  await page.getByLabel('備註').fill('課本');
  await page.getByRole('group', { name: '付款方式' }).getByText('校園支付').click();
  await page.getByLabel('海外消費').check();
  await expect(page.getByText('$1,015')).toBeVisible();
  await page.getByRole('button', { name: '儲存' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: '課本' })).toContainText('$1,015');

  await page.goto(cardUrl);
  await met.click();
  await expect(met).toBeChecked();
  await nav(page, '日曆');
  await expect(page.getByRole('listitem').filter({ hasText: '課本' })).toContainText('省 100');
});

test('spins the card wheel to pick a card and shows its rules', async ({ page }) => {
  for (const name of ['晴空卡', '漫步卡', '遠行卡']) {
    await callApi(page, 'cards/create', [cardWithRule(name, {})]);
  }
  await page.goto('/cards');
  const wheel = page.getByRole('group', { name: '挑選卡片' });
  const chosen = wheel.locator('[aria-pressed=true]');
  const first = await chosen.getAttribute('aria-label');

  await expect(wheel).toHaveAttribute('style', /--angle: -?0deg/);
  const box = (await wheel.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 100);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - box.width * 0.35, box.y + 100, { steps: 8 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect(chosen).not.toHaveAttribute('aria-label', first!);
  await expect(chosen).toHaveCSS('z-index', '100');

  await chosen.press('ArrowLeft');
  await expect(chosen).toHaveAttribute('aria-label', first!);
  await expect(chosen).toBeFocused();
  const name = first!.split(' ').at(-1)!;
  await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
  await expect(page.getByText(`${name}加碼`)).toBeVisible();

  await chosen.click({ force: true });
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('joins a card only after it has rules', async ({ page }) => {
  await page.goto('/cards/rules');
  await page.getByRole('button', { name: '新增卡片' }).click();
  await page.getByRole('button', { name: '找不到?自行輸入' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('銀行').fill('示範銀行');
  await dialog.getByLabel('卡片名稱').fill('比較卡');
  await dialog.getByRole('button', { name: '儲存' }).click();
  await expect(page.getByText('還沒加入我的卡片')).toBeVisible();
  await expect(page.getByRole('button', { name: '加入我的卡片' })).toHaveCount(0);

  await page.getByRole('button', { name: '新增規則' }).click();
  await dialog.getByLabel('活動名稱').fill('國內消費');
  await dialog.getByLabel('回饋率 %').fill('2');
  await dialog.getByRole('button', { name: '儲存' }).click();
  await expect(page.getByRole('button', { name: '加入我的卡片' })).toBeVisible();
  await joinCard(page, '比較卡', thisMonthExpiry());
});

test('filters my cards by bank and expiry', async ({ page }) => {
  await addCard(page, thisMonthExpiry());
  await callApi(page, 'cards/create', [{ ...cardWithRule('晴空卡', {}), bankName: '晴空銀行' }]);
  await page.goto('/cards');
  await pick(page, page.getByLabel('銀行', { exact: true }), '晴空銀行');
  await expect(page.getByRole('heading', { name: '晴空卡', level: 2 })).toBeVisible();
  await pick(page, page.getByLabel('到期日', { exact: true }), '三個月內到期');
  await page.getByRole('button', { name: '顯示全部' }).click();
  await pick(page, page.getByLabel('到期日', { exact: true }), '三個月內到期');
  await expect(page.getByRole('heading', { name: '測試卡', level: 2 })).toBeVisible();
});

test('fills in a purchase from the quick entry line', async ({ page }) => {
  await page.getByLabel('快速記帳').fill('185 午餐 現金');
  await page.getByLabel('快速記帳').press('Enter');
  await expect(page.getByLabel('金額', { exact: true })).toHaveValue('185');
  await expect(page.getByLabel('備註')).toHaveValue('午餐');
  await expect(page.getByRole('radio', { name: '現金' })).toBeChecked();
});
