import { PartialType } from '@nestjs/mapped-types';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { Trim } from '../../common/validation.js';

export class CreateCategoryDto {
  @Trim()
  @IsString({ message: 'El nombre debe ser texto' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(80, { message: 'El nombre no puede superar 80 caracteres' })
  name: string;

  @IsOptional()
  @Trim()
  @IsString({ message: 'El slug debe ser texto' })
  @MaxLength(100, { message: 'El slug no puede superar 100 caracteres' })
  slug?: string;

  @IsOptional()
  @IsString({ message: 'La descripción debe ser texto' })
  @MaxLength(2000, {
    message: 'La descripción no puede superar 2000 caracteres',
  })
  description?: string;

  @IsOptional()
  @Trim()
  @IsString({ message: 'El icono debe ser texto' })
  @IsNotEmpty({ message: 'El icono no puede estar vacío' })
  @MaxLength(60, { message: 'El icono no puede superar 60 caracteres' })
  icon?: string;

  @IsOptional()
  @Trim()
  @Matches(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, {
    message: 'El color debe ser un hexadecimal válido (p. ej. #f97316)',
  })
  color?: string;

  @IsOptional()
  @IsInt({ message: 'El orden debe ser un número entero' })
  order?: number;

  @IsOptional()
  @IsBoolean({ message: 'isActive debe ser booleano' })
  isActive?: boolean;
}

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}
