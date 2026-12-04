import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Trim } from '../common/validation.js';

export const DNS_TYPES = ['A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME'] as const;
export type DnsType = (typeof DNS_TYPES)[number];

/** Nombre de host DNS (etiquetas alfanuméricas/guiones/guion bajo, punto final opcional). */
export const HOSTNAME_RE =
  /^(?=.{1,253}\.?$)(?:[a-zA-Z0-9_](?:[a-zA-Z0-9_-]{0,61}[a-zA-Z0-9])?\.)*[a-zA-Z0-9_](?:[a-zA-Z0-9_-]{0,61}[a-zA-Z0-9])?\.?$/;

export class PortCheckDto {
  @Trim()
  @IsString({ message: 'El host debe ser texto' })
  @IsNotEmpty({ message: 'El host es obligatorio' })
  @MaxLength(253, { message: 'El host es demasiado largo' })
  host: string;

  @IsArray({ message: 'ports debe ser una lista de números' })
  @ArrayMinSize(1, { message: 'Indica al menos un puerto' })
  @ArrayMaxSize(20, { message: 'Como máximo se pueden comprobar 20 puertos' })
  @IsInt({ each: true, message: 'Cada puerto debe ser un número entero' })
  @Min(1, { each: true, message: 'Los puertos deben estar entre 1 y 65535' })
  @Max(65535, {
    each: true,
    message: 'Los puertos deben estar entre 1 y 65535',
  })
  ports: number[];
}

export class DnsQueryDto {
  @Trim()
  @IsString({ message: 'El nombre debe ser texto' })
  @Matches(HOSTNAME_RE, { message: 'El nombre de dominio no es válido' })
  name: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsIn(DNS_TYPES, {
    message: `El tipo debe ser uno de: ${DNS_TYPES.join(', ')}`,
  })
  type?: DnsType;
}

export class GeoIpQueryDto {
  @IsOptional()
  @Trim()
  @IsString({ message: 'La IP debe ser texto' })
  @MaxLength(64, { message: 'La IP no es válida' })
  ip?: string;
}
