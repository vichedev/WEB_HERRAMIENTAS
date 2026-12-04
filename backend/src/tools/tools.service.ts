import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { isURL } from 'class-validator';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Category } from '../categories/category.entity.js';
import { resolveSlug } from '../common/slug.util.js';
import { rejectNulls } from '../common/validation.js';
import { CreateToolDto, UpdateToolDto } from './dto/tool.dto.js';
import { AdminToolQueryDto, PublicToolQueryDto } from './dto/tool-query.dto.js';
import { Tool } from './tool.entity.js';
import { toToolResponse } from './tool.mapper.js';

/** Campos que no admiten null. */
const NON_NULLABLE: Array<keyof CreateToolDto> = [
  'name',
  'slug',
  'shortDescription',
  'description',
  'icon',
  'type',
  'tags',
  'isFeatured',
  'isActive',
  'order',
  'categoryId',
];

function foldText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function normalizeTags(tags: string[]): string[] {
  const seen = new Set<string>();
  for (const tag of tags) {
    const t = tag.trim().toLowerCase();
    if (t) seen.add(t);
  }
  return [...seen];
}

@Injectable()
export class ToolsService {
  constructor(
    @InjectRepository(Tool) private readonly repo: Repository<Tool>,
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
  ) {}

  private baseQuery(): SelectQueryBuilder<Tool> {
    return this.repo
      .createQueryBuilder('tool')
      .innerJoinAndSelect('tool.category', 'category')
      .orderBy('tool.order', 'ASC')
      .addOrderBy('tool.name', 'ASC');
  }

  /**
   * Búsqueda sin distinguir mayúsculas ni acentos ("geolocalizacion" encuentra
   * "Geolocalización") en name, shortDescription y tags. Se hace en memoria
   * porque LOWER() de SQLite solo entiende ASCII; el catálogo es pequeño.
   */
  private applySearch(tools: Tool[], search?: string): Tool[] {
    const term = search ? foldText(search) : '';
    if (!term) return tools;
    return tools.filter((tool) =>
      [tool.name, tool.shortDescription, ...(tool.tags ?? [])].some((field) =>
        foldText(field).includes(term),
      ),
    );
  }

  // ---------- Público ----------

  async findPublic(query: PublicToolQueryDto) {
    const qb = this.baseQuery()
      .where('tool.isActive = :active', { active: true })
      .andWhere('category.isActive = :active', { active: true });
    if (query.category)
      qb.andWhere('category.slug = :slug', { slug: query.category });
    if (query.featured !== undefined) {
      qb.andWhere('tool.isFeatured = :featured', { featured: query.featured });
    }
    const tools = this.applySearch(await qb.getMany(), query.search);
    return (query.limit ? tools.slice(0, query.limit) : tools).map(
      toToolResponse,
    );
  }

  private async findActiveBySlug(slug: string): Promise<Tool> {
    const tool = await this.baseQuery()
      .where('tool.slug = :slug', { slug })
      .andWhere('tool.isActive = :active', { active: true })
      .andWhere('category.isActive = :active', { active: true })
      .getOne();
    if (!tool) throw new NotFoundException('Herramienta no encontrada');
    return tool;
  }

  async findPublicBySlug(slug: string) {
    return toToolResponse(await this.findActiveBySlug(slug));
  }

  async registerView(slug: string) {
    const tool = await this.findActiveBySlug(slug);
    await this.repo.increment({ id: tool.id }, 'views', 1);
    const updated = await this.repo.findOne({
      where: { id: tool.id },
      select: { id: true, views: true },
    });
    return { views: updated?.views ?? tool.views + 1 };
  }

  // ---------- Admin ----------

  async findAllAdmin(query: AdminToolQueryDto) {
    const qb = this.baseQuery();
    if (query.category !== undefined) {
      qb.andWhere('tool.categoryId = :categoryId', {
        categoryId: query.category,
      });
    }
    return this.applySearch(await qb.getMany(), query.search).map(
      toToolResponse,
    );
  }

  async getOrFail(id: number): Promise<Tool> {
    const tool = await this.repo.findOne({
      where: { id },
      relations: { category: true },
    });
    if (!tool) throw new NotFoundException('Herramienta no encontrada');
    return tool;
  }

  async findOneAdmin(id: number) {
    return toToolResponse(await this.getOrFail(id));
  }

  async create(dto: CreateToolDto) {
    const slug = resolveSlug(dto.slug, dto.name);
    await this.ensureSlugFree(slug);
    const tool = this.repo.create({
      ...dto,
      slug,
      tags: normalizeTags(dto.tags ?? []),
    });
    await this.validateTool(tool);
    const saved = await this.repo.save(tool);
    return this.findOneAdmin(saved.id);
  }

  async update(id: number, dto: UpdateToolDto) {
    rejectNulls(dto, NON_NULLABLE);
    const tool = await this.getOrFail(id);
    const { slug: rawSlug, tags, ...rest } = dto;

    if (rawSlug !== undefined) {
      const slug = resolveSlug(rawSlug, dto.name ?? tool.name);
      if (slug !== tool.slug) {
        await this.ensureSlugFree(slug, id);
        tool.slug = slug;
      }
    }
    if (tags !== undefined) tool.tags = normalizeTags(tags);
    Object.assign(tool, rest);
    if (rest.categoryId !== undefined) {
      // Evita que la relación cargada pise el nuevo categoryId al guardar.
      delete (tool as Partial<Tool>).category;
    }

    await this.validateTool(tool);
    await this.repo.save(tool);
    return this.findOneAdmin(id);
  }

  async remove(id: number) {
    const tool = await this.getOrFail(id);
    await this.repo.remove(tool);
    return { success: true };
  }

  /** Reglas de negocio sobre el resultado final (create o merge de PATCH). */
  private async validateTool(tool: Tool): Promise<void> {
    if (tool.type === 'internal') {
      if (!tool.componentKey) {
        throw new BadRequestException(
          'Las herramientas internas requieren "componentKey"',
        );
      }
      tool.externalUrl = null;
    } else if (tool.type === 'external') {
      if (!tool.externalUrl) {
        throw new BadRequestException(
          'Las herramientas externas requieren "externalUrl"',
        );
      }
      if (
        !isURL(tool.externalUrl, {
          protocols: ['http', 'https'],
          require_protocol: true,
        })
      ) {
        throw new BadRequestException(
          '"externalUrl" debe ser una URL válida que empiece por http:// o https://',
        );
      }
      tool.componentKey = null;
    }

    const exists = await this.categories.existsBy({ id: tool.categoryId });
    if (!exists) {
      throw new BadRequestException(
        `La categoría ${tool.categoryId} no existe`,
      );
    }
  }

  private async ensureSlugFree(slug: string, exceptId?: number) {
    const existing = await this.repo.findOneBy({ slug });
    if (existing && existing.id !== exceptId) {
      throw new ConflictException(
        `Ya existe una herramienta con el slug "${slug}"`,
      );
    }
  }
}
