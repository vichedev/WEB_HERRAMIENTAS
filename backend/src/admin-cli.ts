/**
 * Crea o actualiza un usuario administrador.
 *
 *   echo -e "correo\nnombre\ncontraseña" | node dist/admin-cli.js --stdin
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... ADMIN_NAME=... node dist/admin-cli.js
 *
 * Con --stdin lee tres líneas (correo, nombre, contraseña) para que la contraseña
 * no aparezca en la lista de procesos ni en variables de entorno. Lo usa install.sh.
 */
import 'reflect-metadata';
import { Logger, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppConfigModule } from './config/config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { UsersCoreModule } from './users/users.module.js';
import { UsersService } from './users/users.service.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Module({ imports: [AppConfigModule, DatabaseModule, UsersCoreModule] })
class AdminCliModule {}

async function readStdinLines(): Promise<string[]> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString('utf8').split(/\r?\n/);
}

async function run() {
  let email: string;
  let name: string;
  let password: string;
  if (process.argv.includes('--stdin')) {
    const lines = await readStdinLines();
    [email = '', name = '', password = ''] = lines;
  } else {
    email = process.env.ADMIN_EMAIL ?? '';
    name = process.env.ADMIN_NAME ?? '';
    password = process.env.ADMIN_PASSWORD ?? '';
  }
  email = email.trim().toLowerCase();
  name = name.trim() || 'Administrador';

  if (!EMAIL_RE.test(email)) throw new Error('Correo no válido.');
  if (password.length < 8)
    throw new Error('La contraseña debe tener al menos 8 caracteres.');

  const app = await NestFactory.createApplicationContext(AdminCliModule, {
    logger: ['warn', 'error'],
  });
  try {
    const result = await app
      .get(UsersService)
      .upsertAdmin(email, password, name);
    console.log(
      result === 'created'
        ? `Administrador creado: ${email}`
        : `Administrador actualizado: ${email}`,
    );
  } finally {
    await app.close();
  }
}

run().catch((error: unknown) => {
  new Logger('AdminCli').error(
    error instanceof Error ? error.message : String(error),
  );
  process.exit(1);
});
