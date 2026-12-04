import {
  BadRequestException,
  Param,
  ParseIntPipe,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';
import { Transform } from 'class-transformer';

function collectMessages(errors: ValidationError[], parent = ''): string[] {
  const messages: string[] = [];
  for (const error of errors) {
    const path = parent ? `${parent}.${error.property}` : error.property;
    for (const [key, message] of Object.entries(error.constraints ?? {})) {
      messages.push(
        key === 'whitelistValidation'
          ? `La propiedad "${path}" no está permitida`
          : message,
      );
    }
    if (error.children?.length) {
      messages.push(...collectMessages(error.children, path));
    }
  }
  return messages;
}

/** ValidationPipe global con mensajes en español. */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
    exceptionFactory: (errors) =>
      new BadRequestException(collectMessages(errors)),
  });
}

/** @Param('id') entero con mensaje en español. */
export const IdParam = (name = 'id') =>
  Param(
    name,
    new ParseIntPipe({
      exceptionFactory: () =>
        new BadRequestException(
          `El parámetro "${name}" debe ser un número entero`,
        ),
    }),
  );

/** Recorta espacios en strings. */
export const Trim = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

/** Lanza 400 si algún campo obligatorio viene explícitamente a null en un PATCH. */
export function rejectNulls(dto: object, fields: string[]): void {
  const record = dto as Record<string, unknown>;
  const invalid = fields.filter((f) => f in record && record[f] === null);
  if (invalid.length) {
    throw new BadRequestException(
      invalid.map((f) => `El campo "${f}" no puede ser nulo`),
    );
  }
}
