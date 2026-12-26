import { membershipId, type User } from '../domain/entities.js';
import { DomainError } from '../domain/errors.js';
import { requireEmail, requireText } from '../domain/validation.js';
import { save } from '../ports/store.js';
import { personalLedgerId, type Dependencies } from './context.js';

export interface GoogleIdentity {
  subject: string;
  email: string;
  emailVerified: boolean;
  name: string;
  photoUrl: string | null;
}

export const createUserUsecases = ({ store, createId }: Dependencies) => ({
  async signIn(identity: GoogleIdentity): Promise<User> {
    if (!identity.emailVerified) throw new DomainError('forbidden', 'Google 帳號的 Email 尚未驗證');
    const email = requireEmail(identity.email);
    const [linked] = await store.users.find({ where: { googleSubject: identity.subject } });
    if (linked) return linked;

    const [invited] = await store.users.find({ where: { email } });
    if (invited?.googleSubject) throw new DomainError('conflict', '此 Email 已連結其他 Google 帳號');

    const user: User = {
      id: invited?.id ?? createId(),
      googleSubject: identity.subject,
      email,
      name: identity.name.trim().slice(0, 100) || email.split('@')[0],
      photoUrl: identity.photoUrl,
    };
    const ledgerId = personalLedgerId(user.id);
    await store.commit([
      save('users', user),
      save('ledgers', { id: ledgerId, name: '日常個人帳本', shared: false, statementDay: null, closings: [], ignoreRewards: false, ignoredRules: [], inviteCode: null }),
      save('memberships', { id: membershipId(ledgerId, user.id), ledgerId, userId: user.id, role: 'owner', accepted: true }),
    ]);
    return user;
  },

  async profile(userId: string): Promise<User> {
    const user = await store.users.get(userId);
    if (!user) throw new DomainError('not-found', '找不到使用者');
    return user;
  },

  async rename(userId: string, name: string): Promise<User> {
    const user = { ...(await this.profile(userId)), name: requireText(name, '顯示名稱', 100) };
    await store.commit([save('users', user)]);
    return user;
  },
});
