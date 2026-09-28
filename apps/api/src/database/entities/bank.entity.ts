import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('banks')
export class Bank {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 10, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 50 })
  name: string;

  @Column({ type: 'varchar', length: 30 })
  shortName: string;

  @Column({ type: 'varchar', length: 50, default: 'stone' })
  color: string;

  @Column({ type: 'text', nullable: true })
  icon: string;

  @Column({ type: 'text', nullable: true })
  logoUrl: string;

  @Column({ type: 'boolean', default: true })
  isSystem: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
