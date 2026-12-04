import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

/**
 * UsersService global (lo necesitan JwtAuthGuard en cualquier módulo y el seeder).
 * Separado del controlador para poder usarlo sin HTTP (npm run seed).
 */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersCoreModule {}

/** Rutas /api/admin/users (solo rol admin). */
@Module({
  controllers: [UsersController],
})
export class UsersModule {}
