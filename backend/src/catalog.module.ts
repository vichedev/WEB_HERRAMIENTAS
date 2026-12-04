import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin/admin.controller.js';
import {
  AdminCategoriesController,
  CategoriesController,
} from './categories/categories.controller.js';
import { CategoriesService } from './categories/categories.service.js';
import { Category } from './categories/category.entity.js';
import { Tool } from './tools/tool.entity.js';
import {
  AdminToolsController,
  ToolsController,
} from './tools/tools.controller.js';
import { ToolsService } from './tools/tools.service.js';

/** Categorías + herramientas + estadísticas/subidas del panel admin. */
@Module({
  imports: [TypeOrmModule.forFeature([Category, Tool])],
  controllers: [
    CategoriesController,
    AdminCategoriesController,
    ToolsController,
    AdminToolsController,
    AdminController,
  ],
  providers: [CategoriesService, ToolsService],
  exports: [CategoriesService, ToolsService],
})
export class CatalogModule {}
