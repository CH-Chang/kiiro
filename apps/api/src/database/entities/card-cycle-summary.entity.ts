import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Unique,
} from 'typeorm';
import { PaymentMethod } from './payment-method.entity.js';
import { CardCycleRuleUsage } from './card-cycle-rule-usage.entity.js';

@Entity('card_cycle_summaries')
@Unique(['paymentMethodId', 'cycleKey'])
export class CardCycleSummary {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  paymentMethodId: string;

  @ManyToOne(() => PaymentMethod, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'paymentMethodId' })
  paymentMethod: PaymentMethod;

  @Column({ type: 'varchar', length: 20 })
  cycleKey: string;

  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 })
  totalSpent: number;

  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 })
  totalCashback: number;

  @OneToMany(() => CardCycleRuleUsage, (usage) => usage.cycleSummary, { cascade: true })
  ruleUsages: CardCycleRuleUsage[];

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
