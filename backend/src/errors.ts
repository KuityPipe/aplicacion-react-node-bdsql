// Errores de la API y utilidades para describirlos en los logs. Sin decoradores: db:setup también lo usa.

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_ERROR';

/** Un error con status HTTP y código: el filtro de excepciones lo convierte en { error: { code, message } }. */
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

/** Texto para el log de un error que no se sabe qué es. AggregateError puede llegar sin mensaje. */
export function describeError(error: unknown): string {
  if (error instanceof Error) {
    return error.message || codeOf(error) || error.name;
  }
  return String(error);
}

/** El código de un error de Node o de PostgreSQL (ECONNREFUSED, 28P01…), si trae uno. */
export function codeOf(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return typeof error.code === 'string' ? error.code : undefined;
  }
  return undefined;
}
