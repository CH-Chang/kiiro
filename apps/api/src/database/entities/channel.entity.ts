import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('channels')
export class Channel {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 50 })
  name: string;

  @Column({ type: 'text', nullable: true })
  icon: string;

  @Column({ type: 'varchar', length: 50, default: 'GENERAL' })
  category: string;

  @Column({ type: 'boolean', default: true })
  isSystem: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
