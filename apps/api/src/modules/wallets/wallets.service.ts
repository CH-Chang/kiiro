import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Wallet, WalletMember, TransactionWallet, User } from '../../database/entities/index.js';
import { WalletType, WalletRole, calculateBillingCycleKey } from '@kiiro/shared';

@Injectable()
export class WalletsService {
  constructor(
    @InjectRepository(Wallet)
    private readonly walletRepo: Repository<Wallet>,
    @InjectRepository(WalletMember)
    private readonly memberRepo: Repository<WalletMember>,
    @InjectRepository(TransactionWallet)
    private readonly twRepo: Repository<TransactionWallet>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  private generateInviteCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  async findUserWallets(userId: string): Promise<any[]> {
    const memberships = await this.memberRepo.find({
      where: { userId },
      relations: ['wallet', 'wallet.members', 'wallet.members.user'],
    });

    // 附帶該成員在該帳本的角色
    return memberships.map((m) => {
      const w = m.wallet;
      return {
        ...w,
        currentUserRole: m.role,
        isOwner: m.role === WalletRole.OWNER,
        membersCount: w.members?.length || 1,
      };
    });
  }

  async createWallet(
    userId: string,
    name: string,
    isShared: boolean = true,
    isBillingEnabled: boolean = false,
    billingDay: number = 10,
  ): Promise<Wallet> {
    let inviteCode = this.generateInviteCode();
    while (await this.walletRepo.findOne({ where: { inviteCode } })) {
      inviteCode = this.generateInviteCode();
    }

    const wallet = this.walletRepo.create({
      name,
      type: isShared ? WalletType.SHARED : WalletType.PERSONAL,
      ownerId: userId,
      inviteCode,
      isBillingEnabled: Boolean(isBillingEnabled),
      billingDay: isBillingEnabled ? (Number(billingDay) || 10) : null,
    });
    const savedWallet = await this.walletRepo.save(wallet);

    const member = this.memberRepo.create({
      walletId: savedWallet.id,
      userId,
      role: WalletRole.OWNER,
    });
    await this.memberRepo.save(member);

    return savedWallet;
  }

  async updateWallet(
    walletId: string,
    name?: string,
    isShared?: boolean,
    isBillingEnabled?: boolean,
    billingDay?: number | null,
  ): Promise<Wallet> {
    const wallet = await this.walletRepo.findOne({ where: { id: walletId } });
    if (!wallet) throw new NotFoundException('找不到此帳本');

    if (name !== undefined) wallet.name = name.trim();
    if (isShared !== undefined) {
      wallet.type = isShared ? WalletType.SHARED : WalletType.PERSONAL;
    }
    if (isBillingEnabled !== undefined) {
      wallet.isBillingEnabled = Boolean(isBillingEnabled);
      if (wallet.isBillingEnabled) {
        wallet.billingDay = billingDay ? Number(billingDay) : (wallet.billingDay || 10);
      } else {
        wallet.billingDay = null;
      }
    } else if (billingDay !== undefined && wallet.isBillingEnabled) {
      wallet.billingDay = Number(billingDay);
    }
    return this.walletRepo.save(wallet);
  }

  async deleteWallet(walletId: string, userId: string): Promise<{ success: boolean }> {
    const wallet = await this.walletRepo.findOne({ where: { id: walletId } });
    if (!wallet) throw new NotFoundException('找不到此帳本');

    // 檢查是否為唯一日常個人帳本
    const allUserWallets = await this.memberRepo.find({ where: { userId } });
    if (allUserWallets.length <= 1) {
      throw new BadRequestException('系統至少需保留一個帳本，無法全數刪除');
    }

    // 刪除關聯資料
    await this.twRepo.delete({ walletId });
    await this.memberRepo.delete({ walletId });
    await this.walletRepo.delete({ id: walletId });

    return { success: true };
  }

  async joinByInviteCode(userId: string, inviteCode: string): Promise<Wallet> {
    const wallet = await this.walletRepo.findOne({
      where: { inviteCode: inviteCode.trim().toUpperCase() },
      relations: ['members'],
    });

    if (!wallet) {
      throw new NotFoundException('找不到此邀請碼對應的帳本');
    }

    const existingMember = wallet.members?.find((m) => m.userId === userId);
    if (existingMember) {
      return wallet;
    }

    const newMember = this.memberRepo.create({
      walletId: wallet.id,
      userId,
      role: WalletRole.EDITOR, // 加入者預設為共同編輯
    });
    await this.memberRepo.save(newMember);

    return wallet;
  }

  async getWalletMembers(walletId: string): Promise<any[]> {
    const members = await this.memberRepo.find({
      where: { walletId },
      relations: ['user'],
    });

    return members.map((m) => ({
      id: m.id,
      userId: m.userId,
      displayName: m.user?.displayName || '家庭夥伴',
      email: m.user?.email || 'member@kiiro.app',
      role: m.role,
      joinedAt: m.joinedAt,
    }));
  }

  async updateMemberRole(walletId: string, memberId: string, role: WalletRole): Promise<any> {
    const member = await this.memberRepo.findOne({ where: { id: memberId, walletId } });
    if (!member) throw new NotFoundException('找不到此帳本成員');
    member.role = role;
    return this.memberRepo.save(member);
  }

  async removeMember(walletId: string, memberId: string): Promise<{ success: boolean }> {
    const member = await this.memberRepo.findOne({ where: { id: memberId, walletId } });
    if (!member) throw new NotFoundException('找不到此帳本成員');
    if (member.role === WalletRole.OWNER) {
      throw new BadRequestException('擁有者無法直接退出帳本');
    }
    await this.memberRepo.delete({ id: memberId });
    return { success: true };
  }

  async addMember(
    walletId: string,
    displayName: string,
    email: string,
    role: WalletRole = WalletRole.VIEWER,
  ): Promise<any> {
    const wallet = await this.walletRepo.findOne({ where: { id: walletId } });
    if (!wallet) throw new NotFoundException('找不到此帳本');

    // 檢查或建立虛擬/真實 User
    let user = await this.userRepo.findOne({ where: { email: email.trim().toLowerCase() } });
    if (!user) {
      user = this.userRepo.create({
        id: `user-${Date.now()}`,
        email: email.trim().toLowerCase(),
        displayName: displayName.trim(),
        firebaseUid: `uid-${Date.now()}`,
      });
      await this.userRepo.save(user);
    }

    const member = this.memberRepo.create({
      walletId,
      userId: user.id,
      role,
    });
    await this.memberRepo.save(member);

    return {
      id: member.id,
      userId: user.id,
      displayName: user.displayName,
      email: user.email,
      role: member.role,
      joinedAt: member.joinedAt,
    };
  }

  async getWalletSummary(walletId: string): Promise<{
    totalSpent: number;
    totalCashback: number;
    transactionCount: number;
    recentTransactions: any[];
  }> {
    const twList = await this.twRepo.find({
      where: { walletId },
      relations: ['transaction', 'transaction.channel'],
      order: { transaction: { transactionDate: 'DESC' } },
      take: 6,
    });

    let totalSpent = 0;
    let totalCashback = 0;

    const allTw = await this.twRepo.find({
      where: { walletId },
      relations: ['transaction'],
    });

    for (const tw of allTw) {
      if (tw.transaction) {
        totalSpent += tw.transaction.originalAmount || 0;
        totalCashback += tw.transaction.cashbackAmount || 0;
      }
    }

    const recentTransactions = twList
      .filter((tw) => !!tw.transaction)
      .map((tw) => ({
        id: tw.transaction.id,
        amount: tw.transaction.originalAmount,
        netAmount: tw.transaction.netAmount,
        cashback: tw.transaction.cashbackAmount,
        channelName: tw.transaction.channelSnapshot || tw.transaction.channel?.name || '一般消費',
        note: tw.transaction.note,
        date: tw.transaction.transactionDate,
      }));

    return {
      totalSpent,
      totalCashback,
      transactionCount: allTw.length,
      recentTransactions,
    };
  }

  async getWalletStatement(walletId: string, requestedCycleKey?: string): Promise<any> {
    const wallet = await this.walletRepo.findOne({ where: { id: walletId } });
    if (!wallet) throw new NotFoundException('找不到此帳本');

    const twList = await this.twRepo.find({
      where: { walletId },
      relations: ['transaction', 'transaction.channel'],
      order: { transaction: { transactionDate: 'DESC' } },
    });

    const isBillingEnabled = Boolean(wallet.isBillingEnabled && wallet.billingDay);
    const billingDay = wallet.billingDay || 10;

    const cycleMap = new Map<string, { key: string; label: string; startDate: string; endDate: string; count: number }>();

    const formatCycleInfo = (key: string) => {
      if (isBillingEnabled) {
        const parts = key.split('-');
        if (parts.length === 3) {
          const y = Number(parts[0]);
          const m = Number(parts[1]);
          const d = Number(parts[2]);
          const prevMonthDate = new Date(y, m - 2, d + 1);
          const startYear = prevMonthDate.getFullYear();
          const startMonth = (prevMonthDate.getMonth() + 1).toString().padStart(2, '0');
          const startDay = prevMonthDate.getDate().toString().padStart(2, '0');
          const startDate = `${startYear}-${startMonth}-${startDay}`;
          const endDate = key;
          const label = `${y}/${m.toString().padStart(2, '0')} 期 (${startMonth}/${startDay} ~ ${m.toString().padStart(2, '0')}/${d.toString().padStart(2, '0')})`;
          return { key, label, startDate, endDate };
        }
      }
      const [year, month] = key.split('-');
      const y = Number(year);
      const m = Number(month);
      const lastDay = new Date(y, m, 0).getDate();
      const startDate = `${year}-${month}-01`;
      const endDate = `${year}-${month}-${lastDay.toString().padStart(2, '0')}`;
      const label = `${year} 年 ${month} 月 (自然月)`;
      return { key, label, startDate, endDate };
    };

    const recordsWithCycle = twList
      .filter((tw) => !!tw.transaction)
      .map((tw) => {
        const tx = tw.transaction;
        const txDate = typeof tx.transactionDate === 'string' ? tx.transactionDate.slice(0, 10) : new Date(tx.transactionDate).toISOString().slice(0, 10);
        const cycleKey = isBillingEnabled
          ? calculateBillingCycleKey(txDate, billingDay)
          : txDate.slice(0, 7);

        if (!cycleMap.has(cycleKey)) {
          const info = formatCycleInfo(cycleKey);
          cycleMap.set(cycleKey, { ...info, count: 0 });
        }
        cycleMap.get(cycleKey)!.count += 1;

        return {
          id: tx.id,
          date: txDate,
          cycleKey,
          item: tx.note || tx.channelSnapshot || tx.channel?.name || '一般消費',
          note: tx.note || '',
          originalAmount: Number(tx.originalAmount || 0),
          cashbackAmount: Number(tx.cashbackAmount || 0),
          netAmount: Number(tx.netAmount || 0),
          paymentSnapshot: tx.paymentSnapshot || '',
          channelSnapshot: tx.channelSnapshot || tx.channel?.name || '一般消費',
        };
      });

    const now = new Date();
    const currentKey = isBillingEnabled
      ? calculateBillingCycleKey(now, billingDay)
      : `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;

    if (!cycleMap.has(currentKey)) {
      cycleMap.set(currentKey, { ...formatCycleInfo(currentKey), count: 0 });
    }

    const availableCycles = Array.from(cycleMap.values()).sort((a, b) => b.key.localeCompare(a.key));

    const activeCycleKey = requestedCycleKey && (requestedCycleKey === 'ALL' || cycleMap.has(requestedCycleKey))
      ? requestedCycleKey
      : (availableCycles[0]?.key || currentKey);

    const activeCycleInfo = activeCycleKey === 'ALL'
      ? { key: 'ALL', label: '所有歷史帳目明細', startDate: '', endDate: '' }
      : (cycleMap.get(activeCycleKey) || formatCycleInfo(activeCycleKey));

    const filteredItems = activeCycleKey === 'ALL'
      ? recordsWithCycle
      : recordsWithCycle.filter((r) => r.cycleKey === activeCycleKey);

    let totalOriginalAmount = 0;
    let totalCashbackAmount = 0;
    let totalNetAmount = 0;

    for (const item of filteredItems) {
      totalOriginalAmount += item.originalAmount;
      totalCashbackAmount += item.cashbackAmount;
      totalNetAmount += item.netAmount;
    }

    return {
      wallet: {
        id: wallet.id,
        name: wallet.name,
        isBillingEnabled,
        billingDay: isBillingEnabled ? billingDay : null,
      },
      activeCycleKey,
      activeCycleLabel: activeCycleInfo.label,
      startDate: activeCycleInfo.startDate,
      endDate: activeCycleInfo.endDate,
      availableCycles,
      summary: {
        totalOriginalAmount,
        totalCashbackAmount,
        totalNetAmount,
        count: filteredItems.length,
      },
      items: filteredItems,
    };
  }
}

