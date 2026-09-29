import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { WalletType } from '@kiiro/shared';
import { User } from './user.entity.js';
import { WalletMember } from './wallet-member.entity.js';
import { TransactionWallet } from './transaction-wallet.entity.js';

@Entity('wallets')
export class Wallet {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({
    type: 'simple-enum',
    enum: WalletType,
    default: WalletType.PERSONAL,
  })
  type: WalletType;

  @Column({ type: 'uuid' })
  ownerId: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @Column({ type: 'varchar', length: 32, unique: true, nullable: true })
  inviteCode: string;

  @Column({ type: 'boolean', default: false })
  isBillingEnabled: boolean;

  @Column({ type: 'int', nullable: true, default: null })
  billingDay: number | null;

  @OneToMany(() => WalletMember, (member) => member.wallet)
  members: WalletMember[];

  @OneToMany(() => TransactionWallet, (tw) => tw.wallet)
  transactionWallets: TransactionWallet[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
