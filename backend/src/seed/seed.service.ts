import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AppConfig } from '../config/configuration.js';
import { Category } from '../categories/category.entity.js';
import { Tool } from '../tools/tool.entity.js';
import { UsersService } from '../users/users.service.js';
import { SEED_CATEGORIES, SEED_TOOLS } from './seed.data.js';

export interface SeedOptions {
  /** Sobrescribe los campos de contenido de los registros sembrados que ya existan. */
  update?: boolean;
}

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
    @InjectRepository(Tool) private readonly tools: Repository<Tool>,
    private readonly users: UsersService,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.ensureAdmin();
    if (!this.config.get<boolean>('seedOnBoot')) return;
    if ((await this.categories.count()) === 0) {
      this.logger.log('Base de datos vacía: sembrando catálogo inicial...');
      await this.seedCatalog();
    }
  }

  async ensureAdmin(): Promise<void> {
    const admin = this.config.getOrThrow<AppConfig['admin']>('admin');
    if (!admin.autoCreate) {
      if ((await this.users.countAdmins()) === 0) {
        this.logger.warn(
          'No hay ningún administrador. Créalo con ./install.sh (opción "Cambiar credenciales") ' +
            'o con: node dist/admin-cli.js',
        );
      }
      return;
    }
    if (await this.users.ensureAdmin(admin.email, admin.password, admin.name)) {
      this.logger.log(`Usuario administrador creado: ${admin.email}`);
    }
  }

  /** Idempotente: crea lo que falte (por slug); con update=true actualiza lo existente. */
  async seedCatalog(options: SeedOptions = {}) {
    const stats = {
      categoriesCreated: 0,
      categoriesUpdated: 0,
      toolsCreated: 0,
      toolsUpdated: 0,
    };
    const categoryIds = new Map<string, number>();

    for (const data of SEED_CATEGORIES) {
      let category = await this.categories.findOneBy({ slug: data.slug });
      if (!category) {
        category = await this.categories.save(this.categories.create(data));
        stats.categoriesCreated++;
      } else if (options.update) {
        Object.assign(category, data);
        category = await this.categories.save(category);
        stats.categoriesUpdated++;
      }
      categoryIds.set(data.slug, category.id);
    }

    for (const [index, data] of SEED_TOOLS.entries()) {
      const { category: categorySlug, ...rest } = data;
      const categoryId = categoryIds.get(categorySlug)!;
      const values = {
        ...rest,
        categoryId,
        componentKey:
          data.type === 'internal' ? (data.componentKey ?? null) : null,
        externalUrl:
          data.type === 'external' ? (data.externalUrl ?? null) : null,
        imageUrl: data.imageUrl ?? null,
        badge: data.badge ?? null,
        isFeatured: data.isFeatured ?? false,
        order: index,
      };

      const existing = await this.tools.findOneBy({ slug: data.slug });
      if (!existing) {
        await this.tools.save(this.tools.create({ ...values, isActive: true }));
        stats.toolsCreated++;
      } else if (options.update) {
        Object.assign(existing, values);
        await this.tools.save(existing);
        stats.toolsUpdated++;
      }
    }

    this.logger.log(
      `Seed: ${stats.categoriesCreated} categorías creadas, ${stats.categoriesUpdated} actualizadas; ` +
        `${stats.toolsCreated} herramientas creadas, ${stats.toolsUpdated} actualizadas`,
    );
    return stats;
  }
}
