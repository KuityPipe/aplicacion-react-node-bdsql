// Errores de la API, siempre con el formato { error: { code, message } }.
import type { ErrorRequestHandler, RequestHandler, Response } from 'express';

export type ErrorCode =
  'VALIDATION_ERROR' | 'NOT_FOUND' | 'SERVICE_UNAVAILABLE' | 'INTERNAL_ERROR';

export class AppError extends Error {
  // Campos declarados aparte: Node no acepta "constructor(readonly status)" al quitar los tipos.
  readonly status: number;
  readonly code: ErrorCode;

  constructor(status: number, code: ErrorCode, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Responde 404 cuando ninguna ruta coincide. */
export const notFoundHandler: RequestHandler = (_req, res) => {
  sendError(res, 404, 'NOT_FOUND', 'La ruta no existe.');
};

/** Convierte cualquier error en una respuesta JSON. Toca: la respuesta y el log. */
export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  next,
) => {
  if (res.headersSent) {
    return next(error);
  }
  if (error instanceof AppError) {
    return sendError(res, error.status, error.code, error.message);
  }
  // Errores del lector de JSON: cuerpo mal formado o demasiado grande.
  const status = statusOf(error);
  if (status !== undefined && status >= 400 && status < 500) {
    return sendError(
      res,
      status,
      'VALIDATION_ERROR',
      'El cuerpo de la petición no es válido.',
    );
  }
  // El detalle queda en el log del servidor; al cliente no se le muestra.
  console.error(error);
  return sendError(res, 500, 'INTERNAL_ERROR', 'Error interno del servidor.');
};

/** Texto para el log de un error que no se sabe qué es. AggregateError puede llegar sin mensaje. */
export function describeError(error: unknown): string {
  if (error instanceof Error) {
    return error.message || codeOf(error) || error.name;
  }
  return String(error);
}

/** El status HTTP que trae un error, si trae uno. */
function statusOf(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    return typeof error.status === 'number' ? error.status : undefined;
  }
  return undefined;
}

/** El código de un error de Node o de PostgreSQL (ECONNREFUSED, 28P01…), si trae uno. */
export function codeOf(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return typeof error.code === 'string' ? error.code : undefined;
  }
  return undefined;
}

function sendError(
  res: Response,
  status: number,
  code: ErrorCode,
  message: string,
): void {
  res.status(status).json({ error: { code, message } });
}
