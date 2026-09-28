import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Wallet, WalletMember } from '../../database/entities/index.js';
import { WalletType, WalletRole } from '@kiiro/shared';

@Injectable()
export class WalletsService {
  constructor(
    @InjectRepository(Wallet)
    private readonly walletRepo: Repository<Wallet>,
    @InjectRepository(WalletMember)
    private readonly memberRepo: Repository<WalletMember>,
  ) {}

  private generateInviteCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  async findUserWallets(userId: string): Promise<Wallet[]> {
    const memberships = await this.memberRepo.find({
      where: { userId },
      relations: ['wallet', 'wallet.members'],
    });
    return memberships.map((m) => m.wallet);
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
      role: WalletRole.MEMBER,
    });
    await this.memberRepo.save(newMember);

    return wallet;
  }
}
