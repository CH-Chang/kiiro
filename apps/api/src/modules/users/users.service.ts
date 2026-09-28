import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, Wallet, Transaction } from '../../database/entities/index.js';

export interface UserProfileDto {
  id: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  isGoogleLinked: boolean;
  totalWallets: number;
  totalTransactions: number;
  joinedAt: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Wallet)
    private readonly walletRepo: Repository<Wallet>,
    @InjectRepository(Transaction)
    private readonly txRepo: Repository<Transaction>,
  ) {}

  async getProfile(userId: string = 'default-user'): Promise<UserProfileDto> {
    let user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      // 容錯確保回傳預設用戶
      user = await this.userRepo.findOne({ where: { id: 'default-user' } });
    }

    if (!user) {
      throw new NotFoundException('找不到使用者資料');
    }

    const [totalWallets, totalTransactions] = await Promise.all([
      this.walletRepo.count({ where: { ownerId: user.id } }),
      this.txRepo.count({ where: { userId: user.id } }),
    ]);

    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName || 'Alex Chang',
      photoUrl: user.photoUrl,
      isGoogleLinked: Boolean(user.firebaseUid),
      totalWallets,
      totalTransactions,
      joinedAt: user.createdAt ? user.createdAt.toISOString() : new Date().toISOString(),
    };
  }

  async updateProfile(
    userId: string = 'default-user',
    updates: { displayName?: string },
  ): Promise<UserProfileDto> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('找不到使用者資料');
    }

    if (updates.displayName === undefined || updates.displayName.trim().length === 0) {
      throw new BadRequestException('顯示名稱不可為空');
    }
    if (updates.displayName.trim().length > 100) {
      throw new BadRequestException('顯示名稱過長');
    }
    user.displayName = updates.displayName.trim();

    await this.userRepo.save(user);
    return this.getProfile(user.id);
  }
}
