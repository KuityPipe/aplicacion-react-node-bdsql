// Pipes: Nest los corre antes del controlador para validar y transformar lo que llega. Usan las mismas reglas de siempre.
import { Injectable, type PipeTransform } from '@nestjs/common';
import type { PostInput } from './posts.types.ts';
import { validatePostId, validatePostInput } from './posts.validation.ts';

/** Valida el cuerpo de un POST: nombre y descripción, sin espacios en los bordes. */
@Injectable()
export class PostInputPipe implements PipeTransform<unknown, PostInput> {
  transform(value: unknown): PostInput {
    return validatePostInput(value);
  }
}

/** Valida el :id de la URL y lo convierte a número. */
@Injectable()
export class PostIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    return validatePostId(value);
  }
}
