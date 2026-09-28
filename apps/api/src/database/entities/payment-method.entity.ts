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
import { Bank } from './bank.entity.js';

@Entity('payment_methods')
export class PaymentMethod {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: true })
  userId: string;

  @ManyToOne(() => User, (user) => user.paymentMethods, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'uuid', nullable: true })
  bankId: string;

  @ManyToOne(() => Bank, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'bankId' })
  bank: Bank;

  @Column({ type: 'varchar', length: 50 })
  bankName: string;

  @Column({ type: 'varchar', length: 100 })
  cardName: string;

  // 卡片產品目錄標記 (true: 系統卡片字典; false: 使用者個人持卡)
  @Column({ type: 'boolean', default: false })
  isCatalog: boolean;

  // 卡片是否已下市/停發 (若下市，既有持卡不受影響，型錄標註已下市)
  @Column({ type: 'boolean', default: false })
  isDiscontinued: boolean;

  // 若為個人持卡，關聯之系統卡片產品 ID
  @Column({ type: 'uuid', nullable: true })
  catalogCardId: string;

  // 卡面圖片（網址或 Base64 格式）
  @Column({ type: 'text', nullable: true })
  imageUrl: string;

  // 敏感資料：末四碼（AES-256 加密存儲）
  @Column({ type: 'text', nullable: true })
  cardLastFour: string;

  // 敏感資料：到期日 MM/YY（AES-256 加密存儲）
  @Column({ type: 'text', nullable: true })
  expiryDate: string;

  // 卡片漸層色彩風格
  @Column({ type: 'varchar', length: 100, default: 'from-stone-900 to-stone-700' })
  cardColor: string;

  // 使用者個人註記 / 暱稱
  @Column({ type: 'varchar', length: 200, nullable: true })
  note: string;

  @Column({ type: 'smallint', default: 10 })
  billingStatementDay: number;

  @Column({ type: 'numeric', precision: 5, scale: 2, default: 0.5 })
  defaultCashbackRate: number;

  @OneToMany(() => CashbackRule, (rule) => rule.paymentMethod)
  rules: CashbackRule[];

  @OneToMany(() => CardCycleSummary, (summary) => summary.paymentMethod)
  cycleSummaries: CardCycleSummary[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
