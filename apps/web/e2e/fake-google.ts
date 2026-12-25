import type { Page } from '@playwright/test';

const script = (name: string) => `
  let onCredential;
  window.google = { accounts: { id: {
    initialize: ({ callback }) => { onCredential = callback; },
    renderButton: (element) => {
      const button = document.createElement('button');
      button.textContent = '使用 Google 登入';
      button.onclick = () => onCredential({ credential: '${name}' });
      element.append(button);
    },
    disableAutoSelect() {},
  } } };`;

export async function fakeGoogle(page: Page, name: string) {
  await page.route(/tw-card-catalog|fonts\.g/, (route) => route.abort());
  await page.route(/accounts\.google/, (route) => route.fulfill({ contentType: 'text/javascript', body: script(name) }));
}
