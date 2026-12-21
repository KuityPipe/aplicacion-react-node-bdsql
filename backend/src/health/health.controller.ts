// GET /api/health: 200 si la API y la base responden. Lo usan Docker y Playwright para saber cuándo está lista.
import { Controller, Get, Inject } from '@nestjs/common';
import {
  CHECK_DATABASE,
  type CheckDatabase,
} from '../database/database.module.ts';
import { AppError } from '../errors.ts';

@Controller('api/health')
export class HealthController {
  // Campo declarado aparte: el proyecto solo usa TypeScript que se pueda borrar (sin "private readonly" en el constructor).
  private readonly checkDatabase: CheckDatabase;

  constructor(@Inject(CHECK_DATABASE) checkDatabase: CheckDatabase) {
    this.checkDatabase = checkDatabase;
  }

  @Get()
  async check(): Promise<{ status: 'ok' }> {
    try {
      await this.checkDatabase();
    } catch {
      throw new AppError(
        503,
        'SERVICE_UNAVAILABLE',
        'La base de datos no responde.',
      );
    }
    return { status: 'ok' };
  }
}
