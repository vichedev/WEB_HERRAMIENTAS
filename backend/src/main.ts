import 'reflect-metadata';
import { mkdirSync } from 'node:fs';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { createValidationPipe } from './common/validation.js';
import { UPLOADS_DIR } from './paths.js';

function parseTrustProxy(value: string): boolean | number | string {
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (/^\d+$/.test(value)) return Number(value);
  return value; // p. ej. "loopback" o lista de IPs/subredes
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  // Respeta X-Forwarded-For (my-ip, geoip y rate limiting) detrás de un proxy.
  app.set(
    'trust proxy',
    parseTrustProxy(config.get<string>('trustProxy', 'true')),
  );
  app.disable('x-powered-by');

  app.setGlobalPrefix('api');
  app.useGlobalPipes(createValidationPipe());
  app.enableCors({
    origin: config.get<string[]>('corsOrigin'),
    credentials: true,
  });

  mkdirSync(UPLOADS_DIR, { recursive: true });
  app.useStaticAssets(UPLOADS_DIR, {
    prefix: '/uploads/',
    index: false,
    setHeaders: (res) => {
      // Evita que un SVG subido ejecute scripts en nuestro origen.
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:",
      );
    },
  });

  app.enableShutdownHooks();
  const port = config.get<number>('port', 3000);
  await app.listen(port);
  logger.log(`MAAT-TOOLS API escuchando en http://localhost:${port}/api`);
}

await bootstrap();
