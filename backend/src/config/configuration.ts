import { fromBackendRoot } from '../paths.js';

export const DEFAULT_JWT_SECRET = 'maat-tools-dev-secret-CAMBIAME';

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

/**
 * Configuración centralizada. Todo tiene valores por defecto para que el
 * backend arranque sin archivo .env.
 */
const configuration = () => ({
  port: parseInt(process.env.PORT ?? '3000', 10) || 3000,
  corsOrigin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  trustProxy: process.env.TRUST_PROXY ?? 'true',
  jwt: {
    secret: process.env.JWT_SECRET || DEFAULT_JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  admin: {
    email: (process.env.ADMIN_EMAIL || 'admin@maat-tools.local').toLowerCase(),
    password: process.env.ADMIN_PASSWORD || 'Admin123!',
    name: process.env.ADMIN_NAME || 'Administrador',
    // false en producción (Docker): el admin se crea con install.sh / admin-cli.
    autoCreate: bool(process.env.ADMIN_AUTO_CREATE, true),
  },
  db: {
    // 'better-sqlite3' (por defecto) | 'postgres'
    type: (process.env.DB_TYPE || 'better-sqlite3') as
      'better-sqlite3' | 'postgres',
    path: fromBackendRoot(process.env.DB_PATH || 'data/maat.sqlite'),
    url: process.env.DATABASE_URL,
    synchronize: bool(process.env.DB_SYNCHRONIZE, true),
    logging: bool(process.env.DB_LOGGING, false),
  },
  seedOnBoot: bool(process.env.SEED_ON_BOOT, true),
  frontendDist: fromBackendRoot(
    process.env.FRONTEND_DIST || '../frontend/dist',
  ),
});

export type AppConfig = ReturnType<typeof configuration>;

export default configuration;
