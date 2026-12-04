import { isAbsolute, resolve } from 'node:path';

/** Carpeta raíz del backend (este archivo compila a dist/paths.js). */
export const BACKEND_ROOT = resolve(import.meta.dirname, '..');

/** Resuelve una ruta relativa respecto a la raíz del backend. */
export function fromBackendRoot(path: string): string {
  return isAbsolute(path) ? path : resolve(BACKEND_ROOT, path);
}

export const UPLOADS_DIR = fromBackendRoot('uploads');
