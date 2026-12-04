import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  CurrentUser,
  JwtAuthGuard,
  Roles,
  RolesGuard,
} from '../auth/auth.guards.js';
import { IdParam } from '../common/validation.js';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto.js';
import { toPublicUser, type User } from './user.entity.js';
import { UsersService } from './users.service.js';

@Controller('admin/users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  async findAll() {
    return (await this.users.findAll()).map(toPublicUser);
  }

  @Post()
  async create(@Body() dto: CreateUserDto) {
    return toPublicUser(await this.users.create(dto));
  }

  @Patch(':id')
  async update(@IdParam() id: number, @Body() dto: UpdateUserDto) {
    return toPublicUser(await this.users.update(id, dto));
  }

  @Delete(':id')
  async remove(@IdParam() id: number, @CurrentUser() me: User) {
    await this.users.remove(id, me.id);
    return { success: true };
  }
}
