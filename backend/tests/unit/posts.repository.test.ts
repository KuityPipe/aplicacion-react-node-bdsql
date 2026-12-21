// Traducción de los errores de unicidad de PostgreSQL a respuestas 409, sin base de datos.
import { describe, expect, it } from 'vitest';
import { AppError } from '../../src/errors.ts';
import { conflictFrom } from '../../src/posts/posts.repository.ts';

/** Un error como los que lanza pg: trae el código de PostgreSQL y, si aplica, el índice violado. */
function pgError(code: string, constraint?: string): Error {
  return Object.assign(new Error('error de PostgreSQL'), { code, constraint });
}

describe('conflictFrom', () => {
  it.each([
    ['posts_nombre_unique', 'Ya existe un post con ese nombre.'],
    ['posts_descripcion_unique', 'Ya existe un post con esa descripción.'],
  ])('traduce la violación de %s a un 409', (constraint, message) => {
    const conflict = conflictFrom(pgError('23505', constraint));

    expect(conflict).toBeInstanceOf(AppError);
    expect(conflict).toMatchObject({ status: 409, code: 'CONFLICT', message });
  });

  it.each([
    ['otro error de PostgreSQL', pgError('23514', 'posts_nombre_not_blank')],
    ['una unicidad que no es de posts', pgError('23505', 'otro_indice')],
    ['un 23505 sin el nombre del índice', pgError('23505')],
    ['algo que no es un error', 'texto'],
  ])('deja pasar %s sin traducirlo', (_label, error) => {
    expect(conflictFrom(error)).toBeUndefined();
  });
});
