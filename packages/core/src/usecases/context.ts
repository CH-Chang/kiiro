import type { Ledger, LedgerRole, Membership } from '../domain/entities.js';
import { membershipId } from '../domain/entities.js';
import { DomainError } from '../domain/errors.js';
import type { Store } from '../ports/store.js';

export interface Dependencies {
  store: Store;
  createId: () => string;
  createInviteCode: () => string;
  now: () => Date;
}

const rank: Record<LedgerRole, number> = { viewer: 0, editor: 1, owner: 2 };

export const personalLedgerId = (userId: string) => `personal:${userId}`;

export async function requireRole(
  store: Store,
  userId: string,
  ledgerId: string,
  minimum: LedgerRole,
): Promise<Membership> {
  const membership = await store.memberships.get(membershipId(ledgerId, userId));
  if (!membership?.accepted) throw new DomainError('not-found', '找不到此帳本');
  if (rank[membership.role] < rank[minimum]) throw new DomainError('forbidden', '你沒有執行此操作的權限');
  return membership;
}

export async function requireLedger(store: Store, ledgerId: string): Promise<Ledger> {
  const ledger = await store.ledgers.get(ledgerId);
  if (!ledger) throw new DomainError('not-found', '找不到此帳本');
  return ledger;
}

export function requireOwned<T extends { userId: string }>(entity: T | null, userId: string, label: string): T {
  if (entity?.userId !== userId) throw new DomainError('not-found', `找不到此${label}`);
  return entity;
}
