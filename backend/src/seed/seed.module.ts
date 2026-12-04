import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../categories/category.entity.js';
import { Tool } from '../tools/tool.entity.js';
import { SeedService } from './seed.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Category, Tool])],
  providers: [SeedService],
  exports: [SeedService],
})
export class SeedModule {}
