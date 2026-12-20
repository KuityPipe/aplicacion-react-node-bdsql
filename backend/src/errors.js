// Errores de la API, siempre con el formato { error: { code, message } }.
export class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Responde 404 cuando ninguna ruta coincide. */
export function notFoundHandler(req, res) {
  sendError(res, 404, 'NOT_FOUND', 'La ruta no existe.');
}

/** Convierte cualquier error en una respuesta JSON. Toca: la respuesta y el log. */
export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }
  if (error instanceof AppError) {
    return sendError(res, error.status, error.code, error.message);
  }
  // Errores del lector de JSON: cuerpo mal formado o demasiado grande.
  if (error.status >= 400 && error.status < 500) {
    return sendError(
      res,
      error.status,
      'VALIDATION_ERROR',
      'El cuerpo de la petición no es válido.',
    );
  }
  // El detalle queda en el log del servidor; al cliente no se le muestra.
  console.error(error);
  return sendError(res, 500, 'INTERNAL_ERROR', 'Error interno del servidor.');
}

function sendError(res, status, code, message) {
  res.status(status).json({ error: { code, message } });
}
