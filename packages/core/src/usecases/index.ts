import { createCardUsecases } from './cards.js';
import { createChannelUsecases } from './channels.js';
import type { Dependencies } from './context.js';
import { createLedgerUsecases } from './ledgers.js';
import { createPaymentToolUsecases } from './payment-tools.js';
import { createTransactionUsecases } from './transactions.js';
import { createUserUsecases } from './users.js';

export const createUsecases = (dependencies: Dependencies) => ({
  users: createUserUsecases(dependencies),
  ledgers: createLedgerUsecases(dependencies),
  cards: createCardUsecases(dependencies),
  channels: createChannelUsecases(dependencies),
  paymentTools: createPaymentToolUsecases(dependencies),
  transactions: createTransactionUsecases(dependencies),
});

export type Usecases = ReturnType<typeof createUsecases>;

type Bound<T> = {
  [M in keyof T]: T[M] extends (userId: string, ...args: infer A) => infer R ? (...args: A) => R : never;
};

export type Gateway = {
  [G in keyof Usecases]: Bound<G extends 'users' ? Omit<Usecases[G], 'signIn'> : Usecases[G]>;
};

export function createGateway(call: (group: string, method: string, args: unknown[]) => Promise<unknown>): Gateway {
  const group = (name: string) =>
    new Proxy({}, { get: (_, method) => (...args: unknown[]) => call(name, String(method), args) });
  return {
    users: group('users'),
    ledgers: group('ledgers'),
    cards: group('cards'),
    channels: group('channels'),
    paymentTools: group('paymentTools'),
    transactions: group('transactions'),
  } as Gateway;
}

export const createLocalGateway = (usecases: Usecases, userId: string): Gateway =>
  createGateway(async (group, method, args) => {
    const methods = usecases[group as keyof Usecases] as unknown as Record<
      string,
      (...args: unknown[]) => Promise<unknown>
    >;
    return methods[method](userId, ...args);
  });

export { personalLedgerId, type Dependencies } from './context.js';
export type { CardInput } from './cards.js';
export type { Invitation, LedgerInput, LedgerView, MemberView } from './ledgers.js';
export type { LedgerEntry, RewardQuote, TargetProgress, TransactionInput } from './transactions.js';
export type { GoogleIdentity } from './users.js';
