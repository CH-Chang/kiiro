import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { WalletRole } from '@kiiro/shared';
import { Wallet } from './wallet.entity.js';
import { User } from './user.entity.js';

@Entity('wallet_members')
@Unique(['walletId', 'userId'])
export class WalletMember {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  walletId: string;

  @ManyToOne(() => Wallet, (wallet) => wallet.members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'walletId' })
  wallet: Wallet;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, (user) => user.walletMembers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({
    type: 'enum',
    enum: WalletRole,
    default: WalletRole.MEMBER,
  })
  role: WalletRole;

  @CreateDateColumn({ type: 'timestamptz' })
  joinedAt: Date;
}
