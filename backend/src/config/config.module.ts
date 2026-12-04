import { ConfigModule } from '@nestjs/config';
import { fromBackendRoot } from '../paths.js';
import configuration from './configuration.js';

/** ConfigModule global: lee backend/.env (opcional) y aplica valores por defecto. */
export const AppConfigModule = ConfigModule.forRoot({
  isGlobal: true,
  cache: true,
  envFilePath: [fromBackendRoot('.env')],
  load: [configuration],
});
