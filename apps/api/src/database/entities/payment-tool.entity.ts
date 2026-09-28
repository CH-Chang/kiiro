import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';
import { PaymentToolCode } from '@kiiro/shared';

@Entity('payment_tools')
export class PaymentTool {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: PaymentToolCode,
    unique: true,
  })
  code: PaymentToolCode;

  @Column({ type: 'varchar', length: 50 })
  name: string;

  @Column({ type: 'boolean', default: true })
  requiresFundingCard: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
