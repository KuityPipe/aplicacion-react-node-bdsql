// Filtro global de excepciones: toda respuesta de error sale con el formato { error: { code, message } }.
import {
  Catch,
  HttpException,
  NotFoundException,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { AppError, type ErrorCode } from './errors.ts';

// @Catch() sin argumentos: atrapa cualquier error, no solo los de Nest.
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    if (res.headersSent) {
      return;
    }
    if (exception instanceof AppError) {
      return send(res, exception.status, exception.code, exception.message);
    }
    // Nest lanza NotFoundException cuando ninguna ruta coincide; la API nunca la lanza por su cuenta.
    if (exception instanceof NotFoundException) {
      return send(res, 404, 'NOT_FOUND', 'La ruta no existe.');
    }
    // Errores del lector de JSON: cuerpo mal formado (400) o demasiado grande (413).
    const status = statusOf(exception);
    if (status !== undefined && status >= 400 && status < 500) {
      return send(
        res,
        status,
        'VALIDATION_ERROR',
        'El cuerpo de la petición no es válido.',
      );
    }
    // El detalle queda en el log del servidor; al cliente no se le muestra.
    console.error(exception);
    send(res, 500, 'INTERNAL_ERROR', 'Error interno del servidor.');
  }
}

/** El status HTTP de una excepción de Nest o de un error que trae status (como los del lector de JSON). */
function statusOf(exception: unknown): number | undefined {
  if (exception instanceof HttpException) {
    return exception.getStatus();
  }
  if (
    typeof exception === 'object' &&
    exception !== null &&
    'status' in exception &&
    typeof exception.status === 'number'
  ) {
    return exception.status;
  }
  return undefined;
}

function send(
  res: Response,
  status: number,
  code: ErrorCode,
  message: string,
): void {
  res.status(status).json({ error: { code, message } });
}
