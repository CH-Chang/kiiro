import {
  Injectable,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, Wallet, Transaction, WalletMember } from '../../database/entities/index.js';
import { WalletType, WalletRole } from '@kiiro/shared';

export interface UserProfileDto {
  id: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  isGoogleLinked: boolean;
  defaultWalletId?: string;
  totalWallets: number;
  totalTransactions: number;
  joinedAt: string;
}

export interface GoogleLoginResultDto {
  success: boolean;
  user: UserProfileDto;
  token: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Wallet)
    private readonly walletRepo: Repository<Wallet>,
    @InjectRepository(WalletMember)
    private readonly memberRepo: Repository<WalletMember>,
    @InjectRepository(Transaction)
    private readonly txRepo: Repository<Transaction>,
  ) {}

  getGoogleClientId(): string {
    return (
      process.env.GOOGLE_CLIENT_ID ||
      '503795136913-qtboj48f54lhf02g177fsv76v69uuer6.apps.googleusercontent.com'
    );
  }

  getGoogleConfig(): { clientId: string } {
    return {
      clientId: this.getGoogleClientId(),
    };
  }

  private generateInviteCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  async getProfile(userId: string = 'default-user'): Promise<UserProfileDto> {
    let user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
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
      defaultWalletId: user.defaultWalletId,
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

  async loginWithGoogle(credential: string): Promise<GoogleLoginResultDto> {
    if (!credential || typeof credential !== 'string') {
      throw new BadRequestException('未提供 Google 登入憑證');
    }

    let tokenInfo: any;
    try {
      const res = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential.trim())}`,
      );
      if (!res.ok) {
        throw new Error(`Google API 回傳 ${res.status}`);
      }
      tokenInfo = await res.json();
    } catch (err: any) {
      throw new UnauthorizedException(`Google 憑證驗證失敗: ${err.message || '無效 Token'}`);
    }

    const configuredClientId = this.getGoogleClientId();
    if (tokenInfo.aud !== configuredClientId) {
      const allowedClientIds = [configuredClientId];
      if (process.env.ADDITIONAL_GOOGLE_CLIENT_IDS) {
        allowedClientIds.push(
          ...process.env.ADDITIONAL_GOOGLE_CLIENT_IDS.split(',').map((id) => id.trim()),
        );
      }
      if (!allowedClientIds.includes(tokenInfo.aud)) {
        throw new UnauthorizedException('Google Client ID 驗證不相符');
      }
    }

    const googleUid = tokenInfo.sub;
    const email = (tokenInfo.email || '').trim().toLowerCase();
    const displayName = tokenInfo.name || email.split('@')[0] || 'Google User';
    const photoUrl = tokenInfo.picture || undefined;

    if (!googleUid || !email) {
      throw new UnauthorizedException('無法自 Google 憑證解析使用者帳號或信箱');
    }

    let user = await this.userRepo.findOne({ where: { firebaseUid: googleUid } });
    if (!user) {
      user = await this.userRepo.findOne({ where: { email } });
    }

    if (user) {
      user.firebaseUid = googleUid;
      if (photoUrl && !user.photoUrl) {
        user.photoUrl = photoUrl;
      }
      if (!user.displayName && displayName) {
        user.displayName = displayName;
      }
      await this.userRepo.save(user);
    } else {
      user = this.userRepo.create({
        firebaseUid: googleUid,
        email,
        displayName,
        photoUrl,
      });
      user = await this.userRepo.save(user);

      let inviteCode = this.generateInviteCode();
      while (await this.walletRepo.findOne({ where: { inviteCode } })) {
        inviteCode = this.generateInviteCode();
      }

      const defaultWallet = this.walletRepo.create({
        name: '日常個人帳本',
        type: WalletType.PERSONAL,
        ownerId: user.id,
        inviteCode,
        isBillingEnabled: false,
      });
      const savedWallet = await this.walletRepo.save(defaultWallet);

      const member = this.memberRepo.create({
        walletId: savedWallet.id,
        userId: user.id,
        role: WalletRole.OWNER,
      });
      await this.memberRepo.save(member);

      user.defaultWalletId = savedWallet.id;
      await this.userRepo.save(user);
    }

    const profile = await this.getProfile(user.id);
    return {
      success: true,
      user: profile,
      token: `kiiro-auth-${user.id}-${Date.now()}`,
    };
  }
}
