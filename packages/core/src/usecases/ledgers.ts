import { membershipId, postingId, type Ledger, type LedgerRole, type Membership, type User } from '../domain/entities.js';
import { DomainError } from '../domain/errors.js';
import { periodKey, periodRange, type IsoDate } from '../domain/calendar.js';
import { requireDate, requireEmail, requireStatementDay, requireText } from '../domain/validation.js';
import { remove, save, type Change } from '../ports/store.js';
import { personalLedgerId, requireLedger, requireRole, type Dependencies } from './context.js';

export interface LedgerInput {
  name: string;
  shared: boolean;
  statementDay: number | null;
  ignoreRewards?: boolean;
  ignoredRules?: string[];
}

export interface LedgerView extends Ledger {
  role: LedgerRole;
  personal: boolean;
}

export interface MemberView {
  userId: string;
  name: string;
  email: string | null;
  photoUrl: string | null;
  role: LedgerRole;
  accepted: boolean;
}

export interface Invitation {
  ledgerId: string;
  ledgerName: string;
  inviter: string;
  role: LedgerRole;
}

type AssignableRole = Exclude<LedgerRole, 'owner'>;

const requireAssignableRole = (role: string): AssignableRole => {
  if (role !== 'editor' && role !== 'viewer') throw new DomainError('invalid', '角色不正確');
  return role;
};

const toView = (ledger: Ledger, { role, userId }: Membership): LedgerView => ({
  ...ledger,
  inviteCode: role === 'owner' ? ledger.inviteCode : null,
  role,
  personal: ledger.id === personalLedgerId(userId),
});

const cleanIgnoredRules = (items: string[] | undefined): string[] => {
  const unique = [...new Set((items ?? []).map((item) => requireText(item, '忽略項目', 401)))];
  if (unique.length > 500) throw new DomainError('invalid', '忽略的項目不可超過 500 筆');
  return unique;
};

const validate = ({ name, shared, statementDay }: LedgerInput) => ({
  name: requireText(name, '帳本名稱', 100),
  shared: Boolean(shared),
  statementDay: statementDay === null ? null : requireStatementDay(statementDay),
});

export function createLedgerUsecases({ store, createId, createInviteCode }: Dependencies) {
  const requireMember = async (ledgerId: string, userId: string) => {
    const member = await store.memberships.get(membershipId(ledgerId, userId));
    if (!member) throw new DomainError('not-found', '找不到此成員');
    return member;
  };

  const membersOf = async (ledgerId: string, viewerRole: LedgerRole): Promise<MemberView[]> => {
    const members = await store.memberships.find({ where: { ledgerId } });
    const users = await store.users.find({ where: { id: members.map((member) => member.userId) } });
    const byId = new Map(users.map((user) => [user.id, user]));
    return members.flatMap(({ userId, role, accepted }) => {
      const user = byId.get(userId);
      if (!user) return [];
      const email = viewerRole === 'viewer' ? null : user.email;
      const { name, photoUrl } = accepted ? user : { name: email ?? '受邀成員', photoUrl: null };
      return [{ userId, role, accepted, name, email, photoUrl }];
    });
  };

  const changeClosings = async (
    userId: string,
    ledgerId: string,
    change: (closings: IsoDate[], ledger: Ledger) => IsoDate[],
  ): Promise<LedgerView> => {
    const membership = await requireRole(store, userId, ledgerId, 'owner');
    const current = await requireLedger(store, ledgerId);
    const ledger = { ...current, closings: change(current.closings, current) };
    await store.commit([save('ledgers', ledger)]);
    return toView(ledger, membership);
  };

  return {
    async list(userId: string): Promise<LedgerView[]> {
      const memberships = await store.memberships.find({ where: { userId, accepted: true } });
      const ledgers = await store.ledgers.find({ where: { id: memberships.map((item) => item.ledgerId) } });
      const byLedger = new Map(memberships.map((item) => [item.ledgerId, item]));
      return ledgers
        .map((ledger) => toView(ledger, byLedger.get(ledger.id)!))
        .sort((a, b) => Number(b.personal) - Number(a.personal) || a.name.localeCompare(b.name, 'zh-Hant'));
    },

    async create(userId: string, input: LedgerInput): Promise<LedgerView> {
      const fields = validate(input);
      const ledger: Ledger = {
        id: createId(),
        ...fields,
        closings: [],
        ignoreRewards: Boolean(input.ignoreRewards),
        ignoredRules: cleanIgnoredRules(input.ignoredRules),
        inviteCode: fields.shared ? createInviteCode() : null,
      };
      const membership: Membership = {
        id: membershipId(ledger.id, userId),
        ledgerId: ledger.id,
        userId,
        role: 'owner',
        accepted: true,
      };
      await store.commit([save('ledgers', ledger), save('memberships', membership)]);
      return toView(ledger, membership);
    },

    async update(userId: string, ledgerId: string, input: LedgerInput): Promise<LedgerView> {
      const membership = await requireRole(store, userId, ledgerId, 'owner');
      const current = await requireLedger(store, ledgerId);
      const fields = validate(input);
      if (fields.shared && ledgerId === personalLedgerId(userId)) {
        throw new DomainError('invalid', '個人帳本無法改為共用,請另外建立共用帳本');
      }
      if (!fields.shared && (await store.memberships.find({ where: { ledgerId }, limit: 2 })).length > 1) {
        throw new DomainError('conflict', '請先移除其他成員,再改為個人帳本');
      }
      const inviteCode = fields.shared ? (current.inviteCode ?? createInviteCode()) : null;
      const closings = fields.statementDay === current.statementDay ? current.closings : [];
      const ignoreRewards = input.ignoreRewards ?? current.ignoreRewards;
      const ignoredRules =
        input.ignoredRules === undefined ? current.ignoredRules : cleanIgnoredRules(input.ignoredRules);
      const ledger = { ...current, ...fields, closings, ignoreRewards, ignoredRules, inviteCode };
      await store.commit([save('ledgers', ledger)]);
      return toView(ledger, membership);
    },

    async close(userId: string, ledgerId: string, date: IsoDate): Promise<LedgerView> {
      requireDate(date);
      return changeClosings(userId, ledgerId, (closings, { statementDay }) => {
        const key = periodKey(date, statementDay);
        const others = closings.filter((item) => periodKey(item, statementDay) !== key);
        return date === periodRange(key, statementDay).to ? others : [...others, date].sort();
      });
    },

    async reopen(userId: string, ledgerId: string, date: IsoDate): Promise<LedgerView> {
      return changeClosings(userId, ledgerId, (closings) => closings.filter((item) => item !== date));
    },

    async delete(userId: string, ledgerId: string): Promise<void> {
      await requireRole(store, userId, ledgerId, 'owner');
      if (ledgerId === personalLedgerId(userId)) throw new DomainError('invalid', '個人帳本無法刪除');

      const [memberships, postings] = await Promise.all([
        store.memberships.find({ where: { ledgerId } }),
        store.postings.find({ where: { ledgerId } }),
      ]);
      const transactionIds = postings.map((posting) => posting.transactionId);
      const [transactions, related] = await Promise.all([
        store.transactions.find({ where: { id: transactionIds } }),
        store.postings.find({ where: { transactionId: transactionIds } }),
      ]);
      const postedElsewhere = new Set(
        related.filter((posting) => posting.ledgerId !== ledgerId).map((posting) => posting.transactionId),
      );
      const rehomed = transactions
        .filter((transaction) => !postedElsewhere.has(transaction.id))
        .map((transaction): Change => {
          const target = personalLedgerId(transaction.userId);
          return save('postings', {
            id: postingId(target, transaction.id),
            ledgerId: target,
            transactionId: transaction.id,
            date: transaction.date,
          });
        });

      await store.commit([
        ...rehomed,
        ...postings.map((posting) => remove('postings', posting.id)),
        ...memberships.map((membership) => remove('memberships', membership.id)),
        remove('ledgers', ledgerId),
      ]);
    },

    async rotateInvite(userId: string, ledgerId: string): Promise<string> {
      await requireRole(store, userId, ledgerId, 'owner');
      const ledger = await requireLedger(store, ledgerId);
      if (!ledger.shared) throw new DomainError('invalid', '只有共用帳本可以邀請成員');
      const inviteCode = createInviteCode();
      await store.commit([save('ledgers', { ...ledger, inviteCode })]);
      return inviteCode;
    },

    async join(userId: string, code: string): Promise<LedgerView> {
      const inviteCode = requireText(code, '邀請碼', 32).toUpperCase();
      const [ledger] = await store.ledgers.find({ where: { inviteCode, shared: true }, limit: 1 });
      if (!ledger) throw new DomainError('not-found', '邀請碼無效或已更換');
      const id = membershipId(ledger.id, userId);
      const existing = await store.memberships.get(id);
      if (existing?.accepted) return toView(ledger, existing);
      const membership: Membership = { id, ledgerId: ledger.id, userId, role: existing?.role ?? 'editor', accepted: true };
      await store.commit([save('memberships', membership)]);
      return toView(ledger, membership);
    },

    async invitations(userId: string): Promise<Invitation[]> {
      const pending = await store.memberships.find({ where: { userId, accepted: false } });
      if (!pending.length) return [];
      const ledgerId = pending.map((item) => item.ledgerId);
      const [ledgers, owners] = await Promise.all([
        store.ledgers.find({ where: { id: ledgerId } }),
        store.memberships.find({ where: { ledgerId, role: 'owner' } }),
      ]);
      const users = await store.users.find({ where: { id: owners.map((owner) => owner.userId) } });
      return pending.flatMap(({ ledgerId, role }) => {
        const ledger = ledgers.find((item) => item.id === ledgerId);
        const ownerId = owners.find((item) => item.ledgerId === ledgerId)?.userId;
        const owner = users.find((user) => user.id === ownerId);
        return ledger && owner ? [{ ledgerId, ledgerName: ledger.name, inviter: `${owner.name}(${owner.email})`, role }] : [];
      });
    },

    async answerInvitation(userId: string, ledgerId: string, accepted: boolean): Promise<void> {
      const membership = await store.memberships.get(membershipId(ledgerId, userId));
      if (!membership) throw new DomainError('not-found', '邀請已取消');
      if (membership.accepted) return;
      await store.commit([accepted ? save('memberships', { ...membership, accepted }) : remove('memberships', membership.id)]);
    },

    async members(userId: string, ledgerId: string): Promise<MemberView[]> {
      const { role } = await requireRole(store, userId, ledgerId, 'viewer');
      return membersOf(ledgerId, role);
    },

    async addMember(
      userId: string,
      ledgerId: string,
      input: { email: string; role: AssignableRole },
    ): Promise<MemberView[]> {
      await requireRole(store, userId, ledgerId, 'owner');
      if (!(await requireLedger(store, ledgerId)).shared) {
        throw new DomainError('invalid', '只有共用帳本可以新增成員');
      }
      const role = requireAssignableRole(input.role);
      const email = requireEmail(input.email);
      const [existing] = await store.users.find({ where: { email } });
      const user: User = existing ?? {
        id: createId(),
        googleSubject: null,
        email,
        name: email.split('@')[0],
        photoUrl: null,
      };
      const id = membershipId(ledgerId, user.id);
      if (await store.memberships.get(id)) throw new DomainError('conflict', '已經邀請過這個 Email');
      await store.commit([
        ...(existing ? [] : [save('users', user)]),
        save('memberships', { id, ledgerId, userId: user.id, role, accepted: false }),
      ]);
      return membersOf(ledgerId, 'owner');
    },

    async changeRole(userId: string, ledgerId: string, memberId: string, role: AssignableRole): Promise<void> {
      await requireRole(store, userId, ledgerId, 'owner');
      const member = await requireMember(ledgerId, memberId);
      if (member.role === 'owner') throw new DomainError('invalid', '請使用轉移擁有權');
      const ledger = await requireLedger(store, ledgerId);
      await store.commit([
        save('memberships', { ...member, role: requireAssignableRole(role) }),
        ...(role === 'viewer' ? [save('ledgers', { ...ledger, inviteCode: createInviteCode() })] : []),
      ]);
    },

    async transferOwnership(userId: string, ledgerId: string, memberId: string): Promise<void> {
      const owner = await requireRole(store, userId, ledgerId, 'owner');
      if (ledgerId === personalLedgerId(userId)) throw new DomainError('invalid', '個人帳本無法轉移');
      if (memberId === userId) throw new DomainError('invalid', '你已是此帳本的擁有者');
      const member = await requireMember(ledgerId, memberId);
      if (!member.accepted) throw new DomainError('invalid', '對方尚未接受邀請');
      await store.commit([
        save('memberships', { ...owner, role: 'editor' }),
        save('memberships', { ...member, role: 'owner' }),
      ]);
    },

    async removeMember(userId: string, ledgerId: string, memberId: string): Promise<void> {
      await requireRole(store, userId, ledgerId, memberId === userId ? 'viewer' : 'owner');
      const member = await requireMember(ledgerId, memberId);
      if (member.role === 'owner') throw new DomainError('invalid', '擁有者需先轉移擁有權才能離開');
      const ledger = await requireLedger(store, ledgerId);
      await store.commit([
        remove('memberships', member.id),
        ...(memberId === userId ? [] : [save('ledgers', { ...ledger, inviteCode: createInviteCode() })]),
      ]);
    },
  };
}
