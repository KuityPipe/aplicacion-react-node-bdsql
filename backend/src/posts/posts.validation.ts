// Reglas de los datos de un post. Toca: solo los valores que recibe.
import { AppError } from '../errors.ts';
import type { PostInput } from './posts.types.ts';

// Máximo de una columna integer en PostgreSQL.
const MAX_ID = 2147483647;

/** Valida el cuerpo de un POST. Devuelve solo nombre y descripción, sin espacios en los bordes. */
export function validatePostInput(body: unknown): PostInput {
  // El cuerpo llega sin tipo (unknown): primero se comprueba que sea un objeto.
  const data: Record<string, unknown> =
    typeof body === 'object' && body !== null ? { ...body } : {};
  return {
    nombre: validateText(data.nombre, 'nombre', 100),
    descripcion: validateText(data.descripcion, 'descripción', 500),
  };
}

/** Valida el id de la URL: entero positivo dentro del rango de PostgreSQL. */
export function validatePostId(value: string): number {
  // Solo dígitos y sin cero inicial: rechaza "abc", "1.5", "-1", "0" y "01".
  if (!/^[1-9]\d*$/.test(value) || Number(value) > MAX_ID) {
    throw invalid('El id debe ser un entero positivo.');
  }
  return Number(value);
}

/** Valida un texto obligatorio con largo máximo. */
function validateText(value: unknown, field: string, maxLength: number) {
  if (value === undefined || value === null) {
    throw invalid(`El campo ${field} es obligatorio.`);
  }
  if (typeof value !== 'string') {
    throw invalid(`El campo ${field} debe ser texto.`);
  }
  const text = value.trim();
  if (text === '') {
    throw invalid(`El campo ${field} es obligatorio.`);
  }
  // Cuenta caracteres como PostgreSQL: un emoji vale 1, aunque en JavaScript mida 2.
  if ([...text].length > maxLength) {
    throw invalid(
      `El campo ${field} no puede superar los ${maxLength} caracteres.`,
    );
  }
  return text;
}

function invalid(message: string) {
  return new AppError(400, 'VALIDATION_ERROR', message);
}
