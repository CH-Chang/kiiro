import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UsersService } from '../../src/modules/users/users.service.js';
import { User } from '../../src/database/entities/index.js';

function makeUser(overrides: Partial<User> = {}): User {
  const u = new User();
  u.id = 'default-user';
  u.email = 'ming@kiiro.app';
  u.displayName = '小明';
  u.firebaseUid = 'google-oauth-uid-123456';
  u.photoUrl = undefined as any;
  u.createdAt = new Date('2026-01-01T00:00:00.000Z');
  Object.assign(u, overrides);
  return u;
}

describe('UsersService', () => {
  let service: UsersService;
  let mockUserRepo: any;
  let mockWalletRepo: any;
  let mockTxRepo: any;
  let storedUser: User;

  beforeEach(() => {
    storedUser = makeUser();
    mockUserRepo = {
      findOne: vi.fn(async ({ where }: any) => {
        if (where.id === storedUser.id) return storedUser;
        return null;
      }),
      save: vi.fn(async (u: User) => {
        storedUser = u;
        return u;
      }),
    };
    mockWalletRepo = { count: vi.fn(async () => 2) };
    mockTxRepo = { count: vi.fn(async () => 5) };
    service = new UsersService(mockUserRepo, mockWalletRepo, mockTxRepo);
  });

  it('returns profile with wallet/transaction counts and google link flag', async () => {
    const profile = await service.getProfile('default-user');
    expect(profile.id).toBe('default-user');
    expect(profile.email).toBe('ming@kiiro.app');
    expect(profile.displayName).toBe('小明');
    expect(profile.isGoogleLinked).toBe(true);
    expect(profile.totalWallets).toBe(2);
    expect(profile.totalTransactions).toBe(5);
    expect(profile.joinedAt).toBe('2026-01-01T00:00:00.000Z');
  });

  it('falls back to default displayName when empty', async () => {
    storedUser.displayName = '' as any;
    const profile = await service.getProfile('default-user');
    expect(profile.displayName).toBe('Alex Chang');
  });

  it('marks google as unlinked when firebaseUid missing', async () => {
    storedUser.firebaseUid = '' as any;
    const profile = await service.getProfile('default-user');
    expect(profile.isGoogleLinked).toBe(false);
  });

  it('throws NotFound when no user exists', async () => {
    mockUserRepo.findOne.mockResolvedValue(null);
    await expect(service.getProfile('default-user')).rejects.toThrow('找不到使用者資料');
  });

  it('updates displayName and trims whitespace', async () => {
    const profile = await service.updateProfile('default-user', { displayName: '  新名字  ' });
    expect(profile.displayName).toBe('新名字');
    expect(mockUserRepo.save).toHaveBeenCalledOnce();
  });

  it('rejects empty displayName', async () => {
    await expect(service.updateProfile('default-user', { displayName: '   ' })).rejects.toThrow();
  });

  it('rejects missing displayName', async () => {
    await expect(service.updateProfile('default-user', {})).rejects.toThrow();
  });

  it('throws NotFound when updating unknown user', async () => {
    await expect(service.updateProfile('unknown-id', { displayName: 'AAA' })).rejects.toThrow(
      '找不到使用者資料',
    );
  });
});
