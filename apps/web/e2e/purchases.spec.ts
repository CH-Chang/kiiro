import { addDays, monthKey, statementKey, todayInTaipei } from '@kiiro/core';
import { expect } from '@playwright/test';
import { formatDay } from '../src/shared/format.js';
import { callApi, cardWithRule, pick, savePurchase, test } from './helpers.js';

test('pays from a linked account or a plain balance', async ({ page }) => {
  const account = cardWithRule('隨行帳戶', { rate: 2, match: { paymentToolIds: ['ipass-money'] } });
  await callApi(page, 'cards/create', [{ ...account, kind: 'account', bankName: 'iPASS' }]);
  await page.goto('/record');
  await page.getByText('iPASS MONEY', { exact: true }).click();
  await page.getByLabel('金額', { exact: true }).fill('1000');
  const balance = page.getByRole('button', { name: /帳戶或餘額/ });
  const linked = page.getByRole('button', { name: /iPASS 隨行帳戶/ });
  await expect(page.getByRole('heading', { name: '用哪個付' })).toBeVisible();
  await expect(linked).toHaveAttribute('aria-pressed', 'true');
  await balance.click();
  await expect(balance).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('$1,000')).toBeVisible();
  await linked.click();
  await expect(balance).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByText('$980')).toBeVisible();

  await page.getByText('Apple Pay', { exact: true }).click();
  await expect(linked).toHaveCount(0);
  await page.getByText('iPASS MONEY', { exact: true }).click();
  await linked.click();
  await page.getByLabel('備註').fill('加值付款');
  await page.getByRole('button', { name: '儲存' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: '加值付款' })).toContainText('省 20');
});

test('assigns a purchase to the statement of its posting date', async ({ page }) => {
  const today = todayInTaipei();
  const statementOf = (date: string) => `算在 ${formatDay(statementKey(date, 10))} 結帳的帳單`;
  const estimated = addDays(today, 2);
  const posted = `${monthKey(addDays(`${monthKey(today)}-28`, 7))}-15`;
  await callApi(page, 'cards/create', [{ ...cardWithRule('入帳卡', {}), postingDays: 2 }]);
  await page.goto('/record');
  await page.getByLabel('金額', { exact: true }).fill('500');
  await page.getByLabel('備註').fill('月底消費');
  await expect(page.getByText(`預估 ${formatDay(estimated)} 入帳,${statementOf(estimated)}`)).toBeVisible();

  const field = page.getByRole('button', { name: '入帳日' });
  await field.click();
  await page.getByRole('button', { name: '下個月' }).click();
  await page.getByRole('button', { name: posted, exact: true }).click();
  await expect(field).toContainText(posted.replaceAll('-', ' / '));
  await expect(page.getByText(statementOf(posted))).toBeVisible();
  await expect(page.getByText(/預估/)).toHaveCount(0);

  await page.getByRole('button', { name: '儲存' }).click();
  await page.getByRole('link', { name: '編輯 月底消費' }).click();
  await expect(field).toContainText(posted.replaceAll('-', ' / '));
});

test('keeps the amount wheel and the typed amount together', async ({ page }) => {
  await page.goto('/record');
  const amount = page.getByLabel('金額', { exact: true });
  const wheel = (name: string) => page.getByRole('group', { name: '滾動輸入金額' }).getByRole('spinbutton', { name, exact: true });
  await wheel('千').press('ArrowUp');
  await expect(amount).toHaveValue('1000');
  await wheel('百').press('ArrowDown');
  await expect(amount).toHaveValue('1900');
  await wheel('十').evaluate((element) => element.scrollTo({ top: 160 }));
  await expect(amount).toHaveValue('1940');

  await amount.fill('35');
  await expect(wheel('千')).toHaveAttribute('aria-valuenow', '0');
  await expect(wheel('十')).toHaveAttribute('aria-valuenow', '3');
  await expect(wheel('元')).toHaveAttribute('aria-valuenow', '5');
  await expect.poll(() => wheel('十').evaluate((element) => element.scrollTop)).toBe(120);
});

test('totals the report by bank, card, payment tool and category', async ({ page }) => {
  const { id: cardId } = await callApi(page, 'cards/create', [cardWithRule('報表卡', {})]);
  const { id: channelId } = await callApi(page, 'channels/save', [{ name: '轉角咖啡', categoryId: 'dining' }]);
  await savePurchase(page, { cardId, channelId, paymentToolId: 'physical-card', amount: 1000 });
  await savePurchase(page, { amount: 300 });
  await page.goto('/ledgers/report');
  const row = (title: string, name: string) =>
    page.locator('section').filter({ has: page.getByRole('heading', { name: title }) }).getByRole('listitem').filter({ hasText: name });
  await expect(row('依銀行', '示範銀行')).toContainText('實付 $950');
  await expect(row('依銀行', '示範銀行')).toContainText('原價 $1,000 · 省 50 · 5.0%');
  await expect(row('依銀行', '未指定卡片或帳戶')).toContainText('$300');
  await expect(row('依卡片', '報表卡')).toContainText('$1,000');
  await expect(row('依付款方式', '實體信用卡')).toContainText('$1,000');
  await expect(row('依付款方式', '現金')).toContainText('$300');
  await expect(row('依類別', '餐飲美食')).toContainText('實付 $950');
  await expect(row('依類別', '餐飲美食')).toContainText('原價 $1,000');
  await expect(row('依類別', '未分類')).toContainText('實付 $300');
  await expect(row('依類別', '未分類')).toContainText('原價 $300');
});

test('adds a store and a payment method while recording and combines the rewards', async ({ page }) => {
  const rule = (id: string, rate: number, match = {}) => ({ id, name: id, rate, unit: 'cash', unitValue: 1, stackGroup: id, match });
  const rules = [rule('基本', 0.88), rule('餐飲', 3, { categoryIds: ['dining'] }), rule('自動扣繳', 1)];
  await callApi(page, 'cards/create', [{ ...cardWithRule('聚餐卡', {}), rules }]);
  await page.goto('/record');
  await page.getByLabel('金額', { exact: true }).fill('10000');

  await page.getByRole('button', { name: '新增通路' }).click();
  const channel = page.getByRole('dialog', { name: '新增通路' });
  await channel.getByLabel('通路名稱').fill('巷口火鍋');
  await pick(page, channel.getByLabel('類別'), '餐飲美食');
  await channel.getByRole('button', { name: '儲存' }).click();
  await expect(page.getByRole('radio', { name: '巷口火鍋' })).toBeChecked();

  await page.getByRole('button', { name: '新增付款方式' }).click();
  const tool = page.getByRole('dialog', { name: '新增付款方式' });
  await tool.getByLabel('名稱').fill('校園支付');
  await tool.getByRole('button', { name: '新增', exact: true }).click();
  await expect(page.getByRole('radio', { name: '校園支付' })).toBeChecked();

  await page.getByText('瘋Pay', { exact: true }).click();
  await expect(page.getByText('$9,512')).toBeVisible();
  await page.getByLabel('備註').fill('聚餐');
  await page.getByRole('button', { name: '儲存' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: '聚餐' })).toContainText('省 488');
});
