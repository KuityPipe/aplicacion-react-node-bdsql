// Reglas de validación: particiones de equivalencia y valores límite.
import { describe, expect, it } from 'vitest';
import { AppError } from '../../src/errors.ts';
import {
  validatePostId,
  validatePostInput,
} from '../../src/posts/posts.validation.ts';

/** Ejecuta fn y devuelve el AppError que lanza, para revisar su status y su mensaje. */
function errorOf(fn: () => unknown): AppError {
  try {
    fn();
  } catch (error) {
    if (error instanceof AppError) {
      return error;
    }
    throw error;
  }
  throw new Error('Se esperaba un AppError, pero no se lanzó nada.');
}

const valid = { nombre: 'POST 1', descripcion: 'Hola' };

describe('validatePostInput', () => {
  it('devuelve nombre y descripción sin espacios en los bordes', () => {
    expect(
      validatePostInput({ nombre: '  Mi post ', descripcion: '\tHola\n' }),
    ).toEqual({ nombre: 'Mi post', descripcion: 'Hola' });
  });

  it('descarta los campos que no son nombre ni descripción', () => {
    expect(validatePostInput({ ...valid, id: 99, extra: true })).toEqual(valid);
  });

  it.each([
    ['falta', { descripcion: 'Hola' }],
    ['es null', { nombre: null, descripcion: 'Hola' }],
    ['está vacío', { nombre: '', descripcion: 'Hola' }],
    ['tiene solo espacios', { nombre: '   ', descripcion: 'Hola' }],
    [
      'tiene solo tab y salto de línea',
      { nombre: '\t\n', descripcion: 'Hola' },
    ],
  ])('rechaza como obligatorio un nombre que %s', (_case, body) => {
    const error = errorOf(() => validatePostInput(body));
    expect(error.status).toBe(400);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.message).toBe('El campo nombre es obligatorio.');
  });

  it.each([123, true, ['POST'], { texto: 'POST' }])(
    'rechaza un nombre que no es texto: %j',
    (nombre) => {
      expect(
        errorOf(() => validatePostInput({ nombre, descripcion: 'Hola' }))
          .message,
      ).toBe('El campo nombre debe ser texto.');
    },
  );

  it.each([undefined, null, 'texto', 42])(
    'trata un cuerpo que no es objeto (%j) como si faltaran los campos',
    (body) => {
      expect(errorOf(() => validatePostInput(body)).message).toBe(
        'El campo nombre es obligatorio.',
      );
    },
  );

  it('valida la descripción con el mismo criterio', () => {
    expect(
      errorOf(() => validatePostInput({ nombre: 'POST', descripcion: ' ' }))
        .message,
    ).toBe('El campo descripción es obligatorio.');
  });

  describe('largo máximo (valores límite)', () => {
    it('acepta un nombre de 100 caracteres y rechaza uno de 101', () => {
      expect(
        validatePostInput({ ...valid, nombre: 'a'.repeat(100) }).nombre,
      ).toHaveLength(100);
      expect(
        errorOf(() => validatePostInput({ ...valid, nombre: 'a'.repeat(101) }))
          .message,
      ).toBe('El campo nombre no puede superar los 100 caracteres.');
    });

    it('acepta una descripción de 500 caracteres y rechaza una de 501', () => {
      expect(() =>
        validatePostInput({ ...valid, descripcion: 'a'.repeat(500) }),
      ).not.toThrow();
      expect(
        errorOf(() =>
          validatePostInput({ ...valid, descripcion: 'a'.repeat(501) }),
        ).message,
      ).toBe('El campo descripción no puede superar los 500 caracteres.');
    });

    it('cuenta un emoji como 1 carácter, igual que PostgreSQL', () => {
      // En JavaScript '😀'.length es 2: contar con .length rechazaría 100 emojis.
      expect(() =>
        validatePostInput({ ...valid, nombre: '😀'.repeat(100) }),
      ).not.toThrow();
      expect(() =>
        validatePostInput({ ...valid, nombre: '😀'.repeat(101) }),
      ).toThrow('El campo nombre no puede superar los 100 caracteres.');
    });

    it('mide el largo después de quitar los espacios de los bordes', () => {
      expect(() =>
        validatePostInput({ ...valid, nombre: ` ${'a'.repeat(100)} ` }),
      ).not.toThrow();
    });
  });
});

describe('validatePostId', () => {
  it.each([
    ['1', 1],
    ['42', 42],
    ['2147483647', 2147483647],
  ])('acepta %s', (value, expected) => {
    expect(validatePostId(value)).toBe(expected);
  });

  it.each([
    '0',
    '-1',
    '01',
    '1.5',
    '1e3',
    'abc',
    '',
    ' 1',
    '2147483648',
    '99999999999',
  ])('rechaza "%s"', (value) => {
    const error = errorOf(() => validatePostId(value));
    expect(error.status).toBe(400);
    expect(error.message).toBe('El id debe ser un entero positivo.');
  });
});
