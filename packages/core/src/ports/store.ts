import type {
  Card,
  Category,
  Channel,
  Ledger,
  Membership,
  PaymentTool,
  Posting,
  Transaction,
  User,
} from '../domain/entities.js';

export interface Entities {
  users: User;
  ledgers: Ledger;
  memberships: Membership;
  cards: Card;
  categories: Category;
  channels: Channel;
  transactions: Transaction;
  postings: Posting;
  paymentTools: PaymentTool;
}

export type EntityName = keyof Entities;

type Scalar = string | number | boolean | null;
type ScalarKey<T> = { [K in keyof T]-?: T[K] extends Scalar ? K : never }[keyof T] & string;

export interface Query<T> {
  where?: { [K in ScalarKey<T>]?: T[K] | readonly T[K][] };
  range?: { field: ScalarKey<T>; from?: string; to?: string };
  orderBy?: { field: ScalarKey<T>; direction: 'asc' | 'desc' };
  limit?: number;
}

export interface Repository<T> {
  get(id: string): Promise<T | null>;
  find(query?: Query<T>): Promise<T[]>;
}

export type Change = {
  [K in EntityName]:
    | { type: 'save'; collection: K; entity: Entities[K] }
    | { type: 'remove'; collection: K; id: string };
}[EntityName];

export type Store = { readonly [K in EntityName]: Repository<Entities[K]> } & {
  commit(changes: readonly Change[]): Promise<void>;
};

export const save = <K extends EntityName>(collection: K, entity: Entities[K]) =>
  ({ type: 'save', collection, entity }) as Change;

export const remove = (collection: EntityName, id: string): Change => ({ type: 'remove', collection, id });
