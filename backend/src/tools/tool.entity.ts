import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  type Relation,
} from 'typeorm';
import { Category } from '../categories/category.entity.js';

export const TOOL_TYPES = ['internal', 'external'] as const;
export type ToolType = (typeof TOOL_TYPES)[number];

@Entity('tools')
export class Tool {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 140, unique: true })
  slug: string;

  @Column({ type: 'varchar', length: 160 })
  shortDescription: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ type: 'varchar', length: 60, default: 'wrench' })
  icon: string;

  @Column({ type: 'varchar', length: 500, nullable: true, default: null })
  imageUrl: string | null;

  @Column({ type: 'varchar', length: 20 })
  type: ToolType;

  @Column({ type: 'varchar', length: 80, nullable: true, default: null })
  componentKey: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true, default: null })
  externalUrl: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true, default: null })
  badge: string | null;

  @Column({ type: 'simple-json', default: '[]' })
  tags: string[];

  @Column({ type: 'boolean', default: false })
  isFeatured: boolean;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'int', default: 0 })
  order: number;

  @Column({ type: 'int', default: 0 })
  views: number;

  @Index()
  @Column({ type: 'int' })
  categoryId: number;

  @ManyToOne(() => Category, (category) => category.tools, {
    onDelete: 'RESTRICT',
    nullable: false,
  })
  @JoinColumn({ name: 'categoryId' })
  category: Relation<Category>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
