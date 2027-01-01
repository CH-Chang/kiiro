import { addDays, monthKey, todayInTaipei, weekdayOf } from '@kiiro/core';
import { expect } from '@playwright/test';
import { formatDay } from '../src/shared/format.js';
import { callApi, cardWithRule, savePurchase, test } from './helpers.js';

test('drags over the plan calendar to switch plans for some days', async ({ page }) => {
  const plans = ['玩樂方案', '集點方案'];
  const rules = plans.flatMap((planId) => cardWithRule(planId, { id: planId, planId }).rules);
  await callApi(page, 'cards/create', [{ ...cardWithRule('方案卡', {}), rules }]);
  const next = monthKey(addDays(`${monthKey(todayInTaipei())}-28`, 7));
  const monday = Array.from({ length: 7 }, (_, index) => addDays(`${next}-08`, index)).find((date) => weekdayOf(date) === 1)!;
  const showNextMonth = async () => {
    await page.goto('/cards');
    await page.getByRole('button', { name: '下個月的方案' }).click();
  };
  const day = (offset: number) => page.locator(`[data-day="${addDays(monday, offset)}"]`);
  const expectPlan = (offset: number, plan: string) =>
    expect(day(offset)).toHaveAccessibleName(`${formatDay(addDays(monday, offset))} ${plan}`);
  const brush = page.getByRole('group', { name: '要使用的方案' });

  await showNextMonth();
  await expectPlan(0, '還沒選方案');
  await brush.getByRole('button', { name: '集點方案' }).click();
  await day(-1).click();
  await expectPlan(0, '集點方案');
  await expect(day(0)).toBeEnabled();

  await brush.getByRole('button', { name: '玩樂方案' }).click();
  await day(2).hover();
  const target = (await day(2).boundingBox())!;
  await day(0).hover();
  await page.mouse.down();
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 8 });
  await page.mouse.up();
  await expectPlan(2, '玩樂方案');
  await expect(day(0)).toBeEnabled();

  await showNextMonth();
  await expectPlan(-2, '還沒選方案');
  await expectPlan(-1, '集點方案');
  await expectPlan(0, '玩樂方案');
  await expectPlan(2, '玩樂方案');
  await expectPlan(3, '集點方案');
});

test('rewards the whole period once the amount and count targets are met', async ({ page }) => {
  const rule = { rate: 10, spendTarget: { amount: 1000, count: 2, period: 'month' } };
  const { id: cardId } = await callApi(page, 'cards/create', [cardWithRule('滿額卡', rule)]);
  const purchase = { cardId, paymentToolId: 'physical-card', amount: 600 };
  await savePurchase(page, { ...purchase, note: '滿額甲' });
  await page.goto('/cards');
  await expect(page.getByText('還差 400 元、1 筆')).toBeVisible();
  await expect(page.getByRole('progressbar', { name: '累積金額' })).toHaveAttribute('value', '600');

  await savePurchase(page, { ...purchase, note: '滿額乙' });
  await page.reload();
  await expect(page.getByText('已達標')).toBeVisible();
  await expect(page.getByText('2 / 2 筆')).toBeVisible();
  await page.goto('/calendar');
  await expect(page.getByRole('listitem').filter({ hasText: '滿額' }).filter({ hasText: '省 60' })).toHaveCount(2);
});

test('folds the registration notice and clears it after registering', async ({ page }) => {
  const requirement = { period: 'month', metIn: [], url: 'https://bank.test/join' };
  await callApi(page, 'cards/create', [cardWithRule('登錄卡', { requirement })]);
  await page.goto('/calendar');
  const notice = page.getByRole('region', { name: '還沒登錄的活動' });
  const fold = notice.getByRole('button', { name: '1 個活動還沒登錄' });
  const done = notice.getByRole('button', { name: '已登錄' });
  await expect(notice.getByRole('link', { name: '前往登錄' })).toHaveAttribute('href', requirement.url);
  await fold.click();
  await expect(done).toBeHidden();
  await page.reload();
  await expect(fold).toHaveAttribute('aria-expanded', 'false');
  await expect(done).toBeHidden();
  await fold.click();
  await done.click();
  await expect(notice).toHaveCount(0);
  await page.goto('/cards');
  await expect(page.getByRole('checkbox', { name: '每月條件已達成' })).toBeChecked();
});

test('trims catalogue faces and shows portrait cards upright', async ({ page }) => {
  const picture = (width: number, height: number) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#c00"/></svg>`;
  const listed = { bankCode: '012', discontinued: false };
  await page.route('https://faces.test/**', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: route.request().url().endsWith('tall.svg') ? picture(303, 480) : picture(600, 400) }),
  );
  await page.route('**/catalog/catalog.json', (route) =>
    route.fulfill({
      json: {
        banks: [{ code: '012', name: '示範銀行' }],
        cards: [
          { ...listed, id: 'tall', name: '直式卡', imageUrl: 'https://faces.test/tall.svg', face: { ratio: 0.6313 } },
          { ...listed, id: 'wide', name: '留白卡', imageUrl: 'https://faces.test/wide.svg', face: { ratio: 1.5857, crop: [0.1, 0.1217, 0.8, 0.7567] } },
        ],
      },
    }),
  );
  await page.goto('/cards/rules');
  await page.getByRole('button', { name: '新增卡片' }).click();
  const sizes = async (name: string) => {
    const image = page.getByRole('dialog').getByRole('button', { name: new RegExp(name) }).locator('.tilt > img');
    await expect(image).toHaveCSS('opacity', '1');
    return image.evaluate((element: HTMLElement) => ({
      image: [element.offsetWidth, element.offsetHeight],
      face: [element.parentElement!.clientWidth, element.parentElement!.clientHeight],
    }));
  };
  const tall = await sizes('直式卡');
  expect(tall.face[1] / tall.face[0]).toBeCloseTo(1.586, 1);
  expect(tall.image[0] / tall.face[0]).toBeCloseTo(1, 1);
  expect(tall.image[1] / tall.face[1]).toBeCloseTo(1, 1);
  const wide = await sizes('留白卡');
  expect(wide.face[0] / wide.face[1]).toBeCloseTo(1.586, 1);
  expect(wide.image[0] / wide.face[0]).toBeCloseTo(1.25, 1);
  expect(wide.image[1] / wide.face[1]).toBeCloseTo(1.32, 1);
});

test('finds a card in a long list and shows only the rules in effect', async ({ page }) => {
  const card = cardWithRule('目標卡', {});
  const rules = [...card.rules, { ...card.rules[0], id: 'old', name: '過期活動', endDate: '2020-01-31' }];
  await callApi(page, 'cards/create', [{ ...card, rules }]);
  for (let index = 0; index < 12; index += 1) await callApi(page, 'cards/create', [cardWithRule(`其他卡${index}`, {})]);
  await page.goto('/cards/rules');
  await page.getByLabel('搜尋卡片').fill('目標');
  const list = page.getByRole('list', { name: '卡片', exact: true });
  await expect(list.getByRole('button')).toHaveCount(1);
  await list.getByRole('button', { name: /目標卡/ }).click();
  await expect(page.getByText('過期活動')).toBeVisible();
  await page.getByLabel('只看目前生效').check();
  await expect(page.getByText('過期活動')).toHaveCount(0);
  await expect(page.getByText('目標卡加碼')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('只看目前生效')).toBeChecked();
});
