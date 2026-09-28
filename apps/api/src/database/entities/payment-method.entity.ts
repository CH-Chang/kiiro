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
import { User } from './user.entity.js';
import { CashbackRule } from './cashback-rule.entity.js';
import { CardCycleSummary } from './card-cycle-summary.entity.js';

@Entity('payment_methods')
export class PaymentMethod {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, (user) => user.paymentMethods, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'varchar', length: 50 })
  bankName: string;

  @Column({ type: 'varchar', length: 100 })
  cardName: string;

  @Column({ type: 'varchar', length: 4, nullable: true })
  cardLastFour: string;

  @Column({ type: 'smallint', default: 10 })
  billingStatementDay: number;

  @Column({ type: 'numeric', precision: 5, scale: 2, default: 0.5 })
  defaultCashbackRate: number;

  @OneToMany(() => CashbackRule, (rule) => rule.paymentMethod)
  rules: CashbackRule[];

  @OneToMany(() => CardCycleSummary, (summary) => summary.paymentMethod)
  cycleSummaries: CardCycleSummary[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
