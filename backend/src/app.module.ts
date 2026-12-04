import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Controller, Get, type DynamicModule, Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module.js';
import { CatalogModule } from './catalog.module.js';
import { AppConfigModule } from './config/config.module.js';
import configuration from './config/configuration.js';
import { DatabaseModule } from './database/database.module.js';
import { SeedModule } from './seed/seed.module.js';
import { UsersCoreModule, UsersModule } from './users/users.module.js';
import { UtilsModule } from './utils/utils.module.js';

@Controller('health')
class HealthController {
  @Get()
  health() {
    return { status: 'ok' };
  }
}

/** En producción sirve el build del frontend (SPA) si existe. */
function frontendModule(): DynamicModule[] {
  const dist = configuration().frontendDist;
  if (!existsSync(join(dist, 'index.html'))) return [];
  return [
    ServeStaticModule.forRoot({
      rootPath: dist,
      exclude: ['/api/{*path}', '/uploads/{*path}'],
    }),
  ];
}

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    // Sin guard global: solo se aplica en rutas concretas con @UseGuards(ThrottlerGuard).
    ThrottlerModule.forRoot({
      throttlers: [{ name: 'default', ttl: 60_000, limit: 60 }],
      errorMessage: 'Demasiadas peticiones. Inténtalo de nuevo en un minuto.',
    }),
    UsersCoreModule,
    UsersModule,
    AuthModule,
    CatalogModule,
    UtilsModule,
    SeedModule,
    ...frontendModule(),
  ],
  controllers: [HealthController],
})
export class AppModule {}
