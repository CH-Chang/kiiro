import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Wallet, WalletMember, TransactionWallet, User } from '../../database/entities/index.js';
import { WalletType, WalletRole } from '@kiiro/shared';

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

  async createWallet(userId: string, name: string, isShared: boolean = true): Promise<Wallet> {
    let inviteCode = this.generateInviteCode();
    while (await this.walletRepo.findOne({ where: { inviteCode } })) {
      inviteCode = this.generateInviteCode();
    }

    const wallet = this.walletRepo.create({
      name,
      type: isShared ? WalletType.SHARED : WalletType.PERSONAL,
      ownerId: userId,
      inviteCode,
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

  async updateWallet(walletId: string, name: string, isShared?: boolean): Promise<Wallet> {
    const wallet = await this.walletRepo.findOne({ where: { id: walletId } });
    if (!wallet) throw new NotFoundException('找不到此帳本');

    if (name) wallet.name = name.trim();
    if (isShared !== undefined) {
      wallet.type = isShared ? WalletType.SHARED : WalletType.PERSONAL;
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
}

