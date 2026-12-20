// Reglas de los datos de un post. Toca: solo los valores que recibe.
import { AppError } from '../errors.js';

/** Valida el cuerpo de un POST. Devuelve solo nombre y descripción, sin espacios en los bordes. */
export function validatePostInput(body) {
  return {
    nombre: validateText(body?.nombre, 'nombre', 100),
    descripcion: validateText(body?.descripcion, 'descripción', 500),
  };
}

/** Valida un texto obligatorio con largo máximo. */
function validateText(value, field, maxLength) {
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

function invalid(message) {
  return new AppError(400, 'VALIDATION_ERROR', message);
}
