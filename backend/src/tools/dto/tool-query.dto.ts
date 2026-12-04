import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Trim } from '../../common/validation.js';

const toBool = () =>
  Transform(({ value }) => {
    if (value === undefined || value === '') return undefined;
    if (typeof value === 'boolean') return value;
    const v = String(value).toLowerCase();
    if (v === 'true' || v === '1') return true;
    if (v === 'false' || v === '0') return false;
    return value;
  });

/** GET /api/tools */
export class PublicToolQueryDto {
  @IsOptional()
  @Trim()
  @IsString({ message: 'category debe ser un slug' })
  @MaxLength(100)
  category?: string;

  @IsOptional()
  @toBool()
  @IsBoolean({ message: 'featured debe ser true o false' })
  featured?: boolean;

  @IsOptional()
  @Trim()
  @IsString({ message: 'search debe ser texto' })
  @MaxLength(100, { message: 'La búsqueda no puede superar 100 caracteres' })
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit debe ser un número entero' })
  @Min(1, { message: 'limit debe ser al menos 1' })
  @Max(500, { message: 'limit no puede superar 500' })
  limit?: number;
}

/** GET /api/admin/tools */
export class AdminToolQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'category debe ser el id numérico de la categoría' })
  category?: number;

  @IsOptional()
  @Trim()
  @IsString({ message: 'search debe ser texto' })
  @MaxLength(100, { message: 'La búsqueda no puede superar 100 caracteres' })
  search?: string;
}
