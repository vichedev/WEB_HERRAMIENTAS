import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule, type TypeOrmModuleOptions } from '@nestjs/typeorm';
import type { AppConfig } from '../config/configuration.js';
import { Category } from '../categories/category.entity.js';
import { Tool } from '../tools/tool.entity.js';
import { User } from '../users/user.entity.js';

export const ENTITIES = [Category, Tool, User];

/**
 * Único punto de configuración de la base de datos.
 * - Por defecto: SQLite (better-sqlite3) en DB_PATH.
 * - Postgres: DB_TYPE=postgres + DATABASE_URL (requiere `npm i pg`).
 */
export function buildTypeOrmOptions(db: AppConfig['db']): TypeOrmModuleOptions {
  const common = {
    entities: ENTITIES,
    synchronize: db.synchronize,
    logging: db.logging,
  };

  if (db.type === 'postgres') {
    if (!db.url) {
      throw new Error('DB_TYPE=postgres requiere la variable DATABASE_URL');
    }
    return { type: 'postgres', url: db.url, ...common };
  }

  mkdirSync(dirname(db.path), { recursive: true });
  new Logger('Database').log(`SQLite: ${db.path}`);
  return { type: 'better-sqlite3', database: db.path, ...common };
}

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        buildTypeOrmOptions(config.getOrThrow<AppConfig['db']>('db')),
    }),
  ],
})
export class DatabaseModule {}
