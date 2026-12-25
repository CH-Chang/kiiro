import type { Change, Entities, EntityName, Repository, Store } from '@kiiro/core';
import { runQuery } from './query.js';

class MemoryRepository<T extends { id: string }> implements Repository<T> {
  readonly rows = new Map<string, T>();

  async get(id: string) {
    return structuredClone(this.rows.get(id) ?? null);
  }

  async find(query?: Parameters<Repository<T>['find']>[0]) {
    return structuredClone(runQuery(this.rows.values(), query));
  }
}

export function createMemoryStore(): Store {
  const repositories = {
    users: new MemoryRepository<Entities['users']>(),
    ledgers: new MemoryRepository<Entities['ledgers']>(),
    memberships: new MemoryRepository<Entities['memberships']>(),
    cards: new MemoryRepository<Entities['cards']>(),
    categories: new MemoryRepository<Entities['categories']>(),
    channels: new MemoryRepository<Entities['channels']>(),
    transactions: new MemoryRepository<Entities['transactions']>(),
    postings: new MemoryRepository<Entities['postings']>(),
    paymentTools: new MemoryRepository<Entities['paymentTools']>(),
  };
  const rowsOf = (collection: EntityName) => repositories[collection].rows as Map<string, { id: string }>;

  return {
    ...repositories,
    async commit(changes: readonly Change[]) {
      for (const change of structuredClone(changes)) {
        if (change.type === 'save') rowsOf(change.collection).set(change.entity.id, change.entity);
        else rowsOf(change.collection).delete(change.id);
      }
    },
  };
}
