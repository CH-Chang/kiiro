import { save, type User } from '@kiiro/core';
import { describe, expect, it } from 'vitest';
import { createFakeSheetsStore } from './stores.js';

const user = (id: string, name = id): User => ({ id, googleSubject: null, email: `${id}@example.com`, name, photoUrl: null });

describe('google sheets store', () => {
  it('keeps concurrent writes from separate clients', async () => {
    const google = await createFakeSheetsStore();
    const [first, second] = [google.open(), google.open()];
    await Promise.all([first.users.find(), second.users.find()]);
    await Promise.all([first.commit([save('users', user('a'))]), second.commit([save('users', user('b'))])]);
    expect((await google.open().users.find()).map(({ id }) => id).sort()).toEqual(['a', 'b']);
  });

  it('writes formulas as plain text', async () => {
    const google = await createFakeSheetsStore();
    await google.open().commit([save('users', user('a', '=IMPORTXML("x")'))]);
    expect((await google.open().users.get('a'))?.name).toBe('=IMPORTXML("x")');
  });

  it('sends one request per commit and reads all collections at once', async () => {
    const google = await createFakeSheetsStore();
    const store = google.open();
    google.state.requests = 0;
    await store.commit([save('users', user('a')), save('channels', { id: 'c', userId: 'a', categoryId: 'g', name: 'C' })]);
    await Promise.all([store.users.find(), store.channels.find(), store.cards.find()]);
    expect(google.state.requests).toBe(2);
  });

  it('adds new columns to an older spreadsheet and keeps its cards', async () => {
    const google = await createFakeSheetsStore();
    const sheet = [...google.sheets.values()].find(({ title }) => title === 'cards')!;
    const old = sheet.rows[0].slice(0, sheet.rows[0].indexOf('_deleted') + 1);
    const row = old.map((name) => ({ id: 'old', name: '舊卡', archived: false, _deleted: false })[String(name)] ?? '');
    sheet.rows = [old, row];
    const cards = await google.open().cards.find({ where: { owned: true } });
    expect(cards).toMatchObject([{ id: 'old', name: '舊卡', kind: 'card' }]);
    expect(sheet.rows[0]).toEqual([...old, 'owned', 'postingDays', 'kind']);

    await google.open().commit([save('cards', { ...cards[0], owned: false })]);
    expect((await google.open().cards.get('old'))?.owned).toBe(false);

    sheet.rows.push(row);
    expect((await google.open().cards.get('old'))?.owned).toBe(false);
  });

  it('does not show data that failed to save', async () => {
    const google = await createFakeSheetsStore();
    const store = google.open();
    google.state.failWrites = true;
    await expect(store.commit([save('users', user('a'))])).rejects.toMatchObject({ status: 503 });
    expect(await store.users.find()).toEqual([]);
  });
});
