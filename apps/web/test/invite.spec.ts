import { expect, it } from 'vitest';
import { inviteLink, readInvite, toInviteCode } from '../src/features/ledgers/invite.js';

const server = 'https://kiiro.test';

it('reads the code back from the link in the QR code', () => {
  expect(readInvite(inviteLink(server, 'ABCD2345EFGH'), server)).toBe('ABCD2345EFGH');
  expect(readInvite(' abcd2345efgh ', server)).toBe('ABCD2345EFGH');
});

it('rejects other QR codes and invitations to another server', () => {
  for (const text of ['https://kiiro.test/ledgers', 'https://kiiro.test/?invite=a%20b', 'WIFI:S:home;;', '']) {
    expect(() => readInvite(text, server)).toThrow('這不是 KIIRO 的帳本邀請');
  }
  expect(() => readInvite(inviteLink('https://other.test', 'ABCD'), server)).toThrow('other.test');
  expect(toInviteCode({})).toBeUndefined();
});
