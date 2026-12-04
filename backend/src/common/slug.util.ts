import { BadRequestException } from '@nestjs/common';

/** "Geolocalización de IP" -> "geolocalizacion-de-ip" */
export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Devuelve el slug normalizado (del slug dado o, si falta, del nombre). */
export function resolveSlug(
  slug: string | undefined | null,
  name: string,
): string {
  const result = slugify(slug && slug.trim() ? slug : name);
  if (!result) {
    throw new BadRequestException(
      'No se pudo generar un slug válido: usa letras o números en el nombre o el slug',
    );
  }
  return result;
}
