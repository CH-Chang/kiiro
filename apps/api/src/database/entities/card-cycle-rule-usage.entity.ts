import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { CardCycleSummary } from './card-cycle-summary.entity.js';
import { CashbackRule } from './cashback-rule.entity.js';

@Entity('card_cycle_rule_usages')
@Unique(['cardCycleSummaryId', 'cashbackRuleId'])
export class CardCycleRuleUsage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  cardCycleSummaryId: string;

  @ManyToOne(() => CardCycleSummary, (summary) => summary.ruleUsages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cardCycleSummaryId' })
  cycleSummary: CardCycleSummary;

  @Column({ type: 'uuid' })
  cashbackRuleId: string;

  @ManyToOne(() => CashbackRule, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cashbackRuleId' })
  rule: CashbackRule;

  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 })
  usedCap: number;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
