import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/auth.guards.js';
import { IdParam } from '../common/validation.js';
import { CreateToolDto, UpdateToolDto } from './dto/tool.dto.js';
import { AdminToolQueryDto, PublicToolQueryDto } from './dto/tool-query.dto.js';
import { ToolsService } from './tools.service.js';

@Controller('tools')
export class ToolsController {
  constructor(private readonly tools: ToolsService) {}

  @Get()
  findAll(@Query() query: PublicToolQueryDto) {
    return this.tools.findPublic(query);
  }

  @Get(':slug')
  findOne(@Param('slug') slug: string) {
    return this.tools.findPublicBySlug(slug);
  }

  @Post(':slug/view')
  @HttpCode(200)
  view(@Param('slug') slug: string) {
    return this.tools.registerView(slug);
  }
}

@Controller('admin/tools')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'editor')
export class AdminToolsController {
  constructor(private readonly tools: ToolsService) {}

  @Get()
  findAll(@Query() query: AdminToolQueryDto) {
    return this.tools.findAllAdmin(query);
  }

  @Get(':id')
  findOne(@IdParam() id: number) {
    return this.tools.findOneAdmin(id);
  }

  @Post()
  create(@Body() dto: CreateToolDto) {
    return this.tools.create(dto);
  }

  @Patch(':id')
  update(@IdParam() id: number, @Body() dto: UpdateToolDto) {
    return this.tools.update(id, dto);
  }

  @Delete(':id')
  remove(@IdParam() id: number) {
    return this.tools.remove(id);
  }
}
