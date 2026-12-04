/**
 * Seeder manual: `npm run seed` (crea lo que falte) o `npm run seed -- --update`
 * (además sobrescribe el contenido de las categorías/herramientas sembradas).
 * Nunca duplica registros (upsert por slug) ni cambia la contraseña del admin.
 */
import 'reflect-metadata';
import { Logger, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppConfigModule } from './config/config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { SeedModule } from './seed/seed.module.js';
import { SeedService } from './seed/seed.service.js';
import { UsersCoreModule } from './users/users.module.js';

// El seeder ya se ejecuta explícitamente; evita el auto-seed del arranque.
process.env.SEED_ON_BOOT = 'false';

@Module({
  imports: [AppConfigModule, DatabaseModule, UsersCoreModule, SeedModule],
})
class SeedCliModule {}

async function run() {
  const app = await NestFactory.createApplicationContext(SeedCliModule, {
    logger: ['log', 'warn', 'error'],
  });
  try {
    await app
      .get(SeedService)
      .seedCatalog({ update: process.argv.includes('--update') });
  } finally {
    await app.close();
  }
}

run().catch((error: unknown) => {
  new Logger('Seed').error(error);
  process.exit(1);
});
