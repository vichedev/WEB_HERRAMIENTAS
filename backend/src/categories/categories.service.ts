import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { resolveSlug } from '../common/slug.util.js';
import { rejectNulls } from '../common/validation.js';
import { Tool } from '../tools/tool.entity.js';
import { toToolResponse } from '../tools/tool.mapper.js';
import { Category } from './category.entity.js';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto.js';

export type CategoryResponse = Category & { toolCount?: number };

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category) private readonly repo: Repository<Category>,
    @InjectRepository(Tool) private readonly tools: Repository<Tool>,
  ) {}

  /** Mapa categoryId -> nº de herramientas (solo activas si onlyActive). */
  async countTools(onlyActive: boolean): Promise<Map<number, number>> {
    const qb = this.tools
      .createQueryBuilder('tool')
      .select('tool.categoryId', 'categoryId')
      .addSelect('COUNT(tool.id)', 'count')
      .groupBy('tool.categoryId');
    if (onlyActive) qb.where('tool.isActive = :active', { active: true });
    const rows = await qb.getRawMany<{
      categoryId: number;
      count: string | number;
    }>();
    return new Map(rows.map((r) => [Number(r.categoryId), Number(r.count)]));
  }

  private async withCounts(categories: Category[], onlyActive: boolean) {
    const counts = await this.countTools(onlyActive);
    return categories.map((c) => ({ ...c, toolCount: counts.get(c.id) ?? 0 }));
  }

  // ---------- Público ----------

  async findPublic() {
    const categories = await this.repo.find({
      where: { isActive: true },
      order: { order: 'ASC', name: 'ASC' },
    });
    return this.withCounts(categories, true);
  }

  async findPublicBySlug(slug: string) {
    const category = await this.repo.findOneBy({ slug, isActive: true });
    if (!category) throw new NotFoundException('Categoría no encontrada');
    const tools = await this.tools.find({
      where: { categoryId: category.id, isActive: true },
      relations: { category: true },
      order: { order: 'ASC', name: 'ASC' },
    });
    return {
      ...category,
      toolCount: tools.length,
      tools: tools.map(toToolResponse),
    };
  }

  // ---------- Admin ----------

  async findAllAdmin() {
    const categories = await this.repo.find({
      order: { order: 'ASC', name: 'ASC' },
    });
    return this.withCounts(categories, false);
  }

  async getOrFail(id: number): Promise<Category> {
    const category = await this.repo.findOneBy({ id });
    if (!category) throw new NotFoundException('Categoría no encontrada');
    return category;
  }

  private async withCount(category: Category) {
    const toolCount = await this.tools.countBy({ categoryId: category.id });
    return { ...category, toolCount };
  }

  async create(dto: CreateCategoryDto) {
    const slug = resolveSlug(dto.slug, dto.name);
    await this.ensureSlugFree(slug);
    const category = this.repo.create({ ...dto, slug });
    const saved = await this.repo.save(category);
    return this.withCount(await this.getOrFail(saved.id));
  }

  async update(id: number, dto: UpdateCategoryDto) {
    rejectNulls(dto, Object.keys(dto));
    const category = await this.getOrFail(id);
    const { slug: rawSlug, ...rest } = dto;
    if (rawSlug !== undefined) {
      const slug = resolveSlug(rawSlug, dto.name ?? category.name);
      if (slug !== category.slug) {
        await this.ensureSlugFree(slug, id);
        category.slug = slug;
      }
    }
    Object.assign(category, rest);
    await this.repo.save(category);
    return this.withCount(await this.getOrFail(id));
  }

  async remove(id: number) {
    const category = await this.getOrFail(id);
    const toolCount = await this.tools.countBy({ categoryId: id });
    if (toolCount > 0) {
      throw new ConflictException(
        `No se puede eliminar la categoría: tiene ${toolCount} herramienta(s) asociada(s)`,
      );
    }
    await this.repo.remove(category);
    return { success: true };
  }

  private async ensureSlugFree(slug: string, exceptId?: number) {
    const existing = await this.repo.findOneBy({ slug });
    if (existing && existing.id !== exceptId) {
      throw new ConflictException(
        `Ya existe una categoría con el slug "${slug}"`,
      );
    }
  }
}
