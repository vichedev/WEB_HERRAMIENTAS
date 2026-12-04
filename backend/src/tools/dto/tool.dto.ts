import { PartialType } from '@nestjs/mapped-types';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { Trim } from '../../common/validation.js';
import { TOOL_TYPES, type ToolType } from '../tool.entity.js';

/** "" -> null para campos opcionales anulables. */
const EmptyToNull = () =>
  Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
  });

export class CreateToolDto {
  @Trim()
  @IsString({ message: 'El nombre debe ser texto' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(120, { message: 'El nombre no puede superar 120 caracteres' })
  name: string;

  @IsOptional()
  @Trim()
  @IsString({ message: 'El slug debe ser texto' })
  @MaxLength(140, { message: 'El slug no puede superar 140 caracteres' })
  slug?: string;

  @Trim()
  @IsString({ message: 'La descripción corta debe ser texto' })
  @IsNotEmpty({ message: 'La descripción corta es obligatoria' })
  @MaxLength(160, {
    message: 'La descripción corta no puede superar 160 caracteres',
  })
  shortDescription: string;

  @IsOptional()
  @IsString({ message: 'La descripción debe ser texto' })
  @MaxLength(10000, {
    message: 'La descripción no puede superar 10000 caracteres',
  })
  description?: string;

  @IsOptional()
  @Trim()
  @IsString({ message: 'El icono debe ser texto' })
  @IsNotEmpty({ message: 'El icono no puede estar vacío' })
  @MaxLength(60, { message: 'El icono no puede superar 60 caracteres' })
  icon?: string;

  @IsOptional()
  @EmptyToNull()
  @IsString({ message: 'imageUrl debe ser texto' })
  @MaxLength(500, { message: 'imageUrl no puede superar 500 caracteres' })
  imageUrl?: string | null;

  @IsIn(TOOL_TYPES, { message: 'El tipo debe ser "internal" o "external"' })
  type: ToolType;

  @IsOptional()
  @EmptyToNull()
  @IsString({ message: 'componentKey debe ser texto' })
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'componentKey debe estar en kebab-case (p. ej. "ipv6-generator")',
  })
  @MaxLength(80, { message: 'componentKey no puede superar 80 caracteres' })
  componentKey?: string | null;

  @IsOptional()
  @EmptyToNull()
  @IsString({ message: 'externalUrl debe ser texto' })
  @MaxLength(500, { message: 'externalUrl no puede superar 500 caracteres' })
  externalUrl?: string | null;

  @IsOptional()
  @EmptyToNull()
  @IsString({ message: 'El badge debe ser texto' })
  @MaxLength(30, { message: 'El badge no puede superar 30 caracteres' })
  badge?: string | null;

  @IsOptional()
  @IsArray({ message: 'tags debe ser una lista de textos' })
  @ArrayMaxSize(30, { message: 'No puede haber más de 30 tags' })
  @IsString({ each: true, message: 'Cada tag debe ser texto' })
  @MaxLength(40, {
    each: true,
    message: 'Cada tag puede tener como máximo 40 caracteres',
  })
  tags?: string[];

  @IsOptional()
  @IsBoolean({ message: 'isFeatured debe ser booleano' })
  isFeatured?: boolean;

  @IsOptional()
  @IsBoolean({ message: 'isActive debe ser booleano' })
  isActive?: boolean;

  @IsOptional()
  @IsInt({ message: 'El orden debe ser un número entero' })
  order?: number;

  @IsInt({ message: 'categoryId debe ser un número entero' })
  @Min(1, { message: 'categoryId no es válido' })
  categoryId: number;
}

export class UpdateToolDto extends PartialType(CreateToolDto) {}
