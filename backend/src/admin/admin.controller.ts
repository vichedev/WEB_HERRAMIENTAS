import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { extname } from 'node:path';
import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  Controller,
  ExceptionFilter,
  Get,
  PayloadTooLargeException,
  Post,
  UploadedFile,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { InjectRepository } from '@nestjs/typeorm';
import type { Response } from 'express';
import { diskStorage } from 'multer';
import { Repository } from 'typeorm';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/auth.guards.js';
import { CategoriesService } from '../categories/categories.service.js';
import { Category } from '../categories/category.entity.js';
import { UPLOADS_DIR } from '../paths.js';
import { Tool } from '../tools/tool.entity.js';
import { toToolResponse } from '../tools/tool.mapper.js';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** mimetype -> extensiones permitidas (la primera es la de por defecto). */
const ALLOWED_IMAGES: Record<string, string[]> = {
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/webp': ['.webp'],
  'image/svg+xml': ['.svg'],
  'image/gif': ['.gif'],
};

/** Traduce el error de tamaño de multer. */
@Catch(PayloadTooLargeException)
class UploadTooLargeFilter implements ExceptionFilter {
  catch(_exception: PayloadTooLargeException, host: ArgumentsHost) {
    host.switchToHttp().getResponse<Response>().status(413).json({
      statusCode: 413,
      message: 'El archivo supera el tamaño máximo de 5 MB',
      error: 'Payload Too Large',
    });
  }
}

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'editor')
export class AdminController {
  constructor(
    @InjectRepository(Tool) private readonly tools: Repository<Tool>,
    @InjectRepository(Category)
    private readonly categoriesRepo: Repository<Category>,
    private readonly categories: CategoriesService,
  ) {}

  @Get('stats')
  async stats() {
    const [totalTools, activeTools, featuredTools, totalCategories] =
      await Promise.all([
        this.tools.count(),
        this.tools.countBy({ isActive: true }),
        this.tools.countBy({ isFeatured: true }),
        this.categoriesRepo.count(),
      ]);

    const viewsRow = await this.tools
      .createQueryBuilder('tool')
      .select('COALESCE(SUM(tool.views), 0)', 'total')
      .getRawOne<{ total: string | number }>();

    const topTools = await this.tools.find({
      select: { id: true, name: true, slug: true, views: true },
      order: { views: 'DESC', name: 'ASC' },
      take: 5,
    });

    const counts = await this.categories.countTools(false);
    const categories = await this.categoriesRepo.find({
      order: { order: 'ASC', name: 'ASC' },
    });

    const recentTools = await this.tools.find({
      relations: { category: true },
      order: { createdAt: 'DESC', id: 'DESC' },
      take: 5,
    });

    return {
      totalTools,
      activeTools,
      featuredTools,
      totalCategories,
      totalViews: Number(viewsRow?.total ?? 0),
      topTools: topTools.map(({ id, name, slug, views }) => ({
        id,
        name,
        slug,
        views,
      })),
      toolsByCategory: categories.map((c) => ({
        id: c.id,
        name: c.name,
        color: c.color,
        count: counts.get(c.id) ?? 0,
      })),
      recentTools: recentTools.map(toToolResponse),
    };
  }

  @Post('upload')
  @UseFilters(UploadTooLargeFilter)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
      fileFilter: (_req, file, cb) => {
        if (!ALLOWED_IMAGES[file.mimetype]) {
          return cb(
            new BadRequestException(
              'Formato no permitido: solo imágenes PNG, JPG, WEBP, SVG o GIF',
            ),
            false,
          );
        }
        cb(null, true);
      },
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          mkdirSync(UPLOADS_DIR, { recursive: true });
          cb(null, UPLOADS_DIR);
        },
        filename: (_req, file, cb) => {
          const allowed = ALLOWED_IMAGES[file.mimetype] ?? [];
          const original = extname(file.originalname).toLowerCase();
          const ext = allowed.includes(original) ? original : allowed[0];
          cb(null, `${randomUUID()}${ext}`);
        },
      }),
    }),
  )
  upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException(
        'Debes enviar una imagen en el campo "file"',
      );
    }
    return { url: `/uploads/${file.filename}` };
  }
}
