import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity.js';
import { PaymentTool } from './payment-tool.entity.js';
import { PaymentMethod } from './payment-method.entity.js';
import { Channel } from './channel.entity.js';
import { CashbackRule } from './cashback-rule.entity.js';
import { TransactionWallet } from './transaction-wallet.entity.js';

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, (user) => user.transactions, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'uuid' })
  paymentToolId: string;

  @ManyToOne(() => PaymentTool, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'paymentToolId' })
  paymentTool: PaymentTool;

  @Column({ type: 'uuid', nullable: true })
  paymentMethodId: string;

  @ManyToOne(() => PaymentMethod, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'paymentMethodId' })
  paymentMethod: PaymentMethod;

  @Column({ type: 'uuid', nullable: true })
  channelId: string;

  @ManyToOne(() => Channel, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'channelId' })
  channel: Channel;

  @Column({ type: 'uuid', nullable: true })
  appliedRuleId: string;

  @ManyToOne(() => CashbackRule, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'appliedRuleId' })
  appliedRule: CashbackRule;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  originalAmount: number;

  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 })
  cashbackAmount: number;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  netAmount: number;

  @Column({ type: 'date' })
  transactionDate: string | Date;

  @Column({ type: 'varchar', length: 20 })
  cycleKey: string;

  @Column({ type: 'varchar', length: 100 })
  paymentSnapshot: string;

  @Column({ type: 'varchar', length: 50 })
  channelSnapshot: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  note: string;

  @OneToMany(() => TransactionWallet, (tw) => tw.transaction, { cascade: true })
  wallets: TransactionWallet[];

  @CreateDateColumn()
  createdAt: Date;
}
