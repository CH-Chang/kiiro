import { todayInTaipei } from '@kiiro/core';
import { importSigningKey, signRequest } from '@kiiro/core/signing';
import { expect, test as base, type Browser, type Locator, type Page } from '@playwright/test';
import { fakeGoogle } from './fake-google.js';

const signingKeys = new WeakMap<Page, string>();

const signIn = async (page: Page, name: string) => {
  await fakeGoogle(page, name);
  await page.goto('/');
  const session = page.waitForResponse('**/api/session');
  await page.getByRole('button', { name: '使用 Google 登入' }).click();
  signingKeys.set(page, (await (await session).json()).signingKey);
  await expect(page.getByRole('button', { name: '今天' })).toBeVisible();
};

export const postSigned = async (page: Page, path: string, args: unknown[], signingKey: string, headers = {}) => {
  const body = JSON.stringify(args);
  const date = new Date().toISOString();
  const nonce = crypto.randomUUID();
  const signature = await signRequest(await importSigningKey(signingKey), {
    method: 'POST',
    path: `/api/${path}`,
    date,
    nonce,
    body: new TextEncoder().encode(body),
  });
  return page.request.post(`/api/${path}`, {
    data: body,
    headers: { 'Content-Type': 'application/json', 'X-Date': date, 'X-Nonce': nonce, 'X-Signature': signature, ...headers },
  });
};

export const callApi = async (page: Page, path: string, args: unknown[]) => {
  const response = await postSigned(page, path, args, signingKeys.get(page)!);
  expect(response.ok()).toBe(true);
  return response.json();
};

export const test = base.extend<{ user: string }>({
  user: [
    async ({ page }, use) => {
      const name = `user${crypto.randomUUID().slice(0, 8)}`;
      await signIn(page, name);
      await use(name);
    },
    { auto: true },
  ],
});

export const openAs = async (browser: Browser, name: string) => {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, name);
  return page;
};

export const nav = (page: Page, name: string) =>
  page.getByRole('navigation', { name: '主要功能' }).filter({ visible: true }).getByRole('link', { name, exact: true }).click();

export const openSettings = async (page: Page, section: string) => {
  await nav(page, '設定');
  await page.getByRole('navigation', { name: '設定分類' }).getByRole('link', { name: new RegExp(`^${section}`) }).click();
};

export const pick = async (page: Page, trigger: Locator, name: string) => {
  await trigger.click();
  await page.getByRole('option', { name, exact: true }).click();
};

export const recordCash = async (page: Page, amount: string, note: string) => {
  await page.goto('/record');
  await page.getByLabel('金額', { exact: true }).fill(amount);
  await page.getByLabel('備註').fill(note);
  await page.getByText('現金', { exact: true }).click();
  await page.getByRole('button', { name: '儲存' }).click();
  await expect(page.getByRole('heading', { name: /年.*月/ })).toBeVisible();
};

export const cardWithRule = (name: string, rule: object, owned = true) => ({
  catalogId: null, bankCode: '000', bankName: '示範銀行', name, imageUrl: null, note: '', overseasFeeRate: 1.5, owned,
  statementDay: 10, rounding: 'floor', planPolicy: 'daily', planSwitches: [], caps: [],
  rules: [{ id: 'r', name: `${name}加碼`, rate: 5, unit: 'cash', unitValue: 1, stackGroup: 'bonus', match: {}, ...rule }],
});

export const joinCard = async (page: Page, name: string, expiry: string) => {
  await page.goto('/cards');
  await page.getByRole('button', { name: '新增卡片' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name }).click();
  await dialog.getByLabel('卡號末四碼').fill('3410');
  await dialog.getByLabel('到期月/年').fill(expiry);
  await dialog.getByRole('button', { name: '加入', exact: true }).click();
  await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
  await expect(page).toHaveURL(/\/cards\/[^/]+$/);
};

export const addCard = async (page: Page, expiry: string) => {
  await callApi(page, 'cards/create', [cardWithRule('測試卡', { startDate: '2020-01-01', endDate: '2020-01-31' }, false)]);
  await joinCard(page, '測試卡', expiry);
};

export const thisMonthExpiry = () => {
  const [year, month] = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' }).format().split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toISOString().slice(2, 7).split('-').reverse().join('');
};

export const savePurchase = async (page: Page, purchase: object) => {
  const [ledger] = await callApi(page, 'ledgers/list', []);
  await callApi(page, 'transactions/save', [
    {
      id: crypto.randomUUID(), cardId: null, paymentToolId: 'cash', channelId: null, amount: 100, overseas: false,
      date: todayInTaipei(), note: '', ledgerIds: [ledger.id], ...purchase,
    },
  ]);
};
