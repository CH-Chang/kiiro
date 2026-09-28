import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { PaymentMethod } from './payment-method.entity.js';
import { PaymentTool } from './payment-tool.entity.js';
import { Channel } from './channel.entity.js';

@Entity('cashback_rules')
export class CashbackRule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  paymentMethodId: string;

  @ManyToOne(() => PaymentMethod, (pm) => pm.rules, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'paymentMethodId' })
  paymentMethod: PaymentMethod;

  @Column({ type: 'uuid', nullable: true })
  paymentToolId: string;

  @ManyToOne(() => PaymentTool, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'paymentToolId' })
  paymentTool: PaymentTool;

  @Column({ type: 'uuid', nullable: true })
  channelId: string;

  @ManyToOne(() => Channel, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'channelId' })
  channel: Channel;

  @Column({ type: 'varchar', length: 100 })
  campaignName: string;

  @Column({ type: 'numeric', precision: 5, scale: 2 })
  rate: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true })
  maxCashback: number;

  @Column({ type: 'date' })
  startDate: string;

  @Column({ type: 'date' })
  endDate: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
