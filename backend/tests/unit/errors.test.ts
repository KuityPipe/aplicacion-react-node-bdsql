// Utilidades para describir errores en los logs.
import { describe, expect, it } from 'vitest';
import { codeOf, describeError } from '../../src/errors.ts';

describe('describeError', () => {
  it('usa el mensaje del error', () => {
    expect(describeError(new Error('Falló algo'))).toBe('Falló algo');
  });

  it('usa el código si el error no trae mensaje, como un AggregateError de conexión', () => {
    const error = Object.assign(new AggregateError([], ''), {
      code: 'ECONNREFUSED',
    });

    expect(describeError(error)).toBe('ECONNREFUSED');
  });

  it('convierte a texto lo que no es un Error', () => {
    expect(describeError('texto suelto')).toBe('texto suelto');
  });
});

describe('codeOf', () => {
  it('devuelve el código de un error de Node o de PostgreSQL', () => {
    expect(codeOf({ code: '28P01' })).toBe('28P01');
  });

  it.each([undefined, 'texto', { code: 42 }])(
    'devuelve undefined si no hay un código de texto: %j',
    (value) => {
      expect(codeOf(value)).toBeUndefined();
    },
  );
});
