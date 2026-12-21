// Módulo raíz y configuración común de la app. main.ts y los tests la arman igual.
import { Module, type INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ApiExceptionFilter } from './api-exception.filter.ts';
import { DatabaseModule } from './database/database.module.ts';
import { HealthController } from './health/health.controller.ts';
import { PostsModule } from './posts/posts.module.ts';

@Module({
  imports: [DatabaseModule, PostsModule],
  controllers: [HealthController],
})
export class AppModule {}

/** Formato de errores y sin anunciar Express. Toca: la app que recibe. */
export function configureApp(app: INestApplication): void {
  // Las rutas llevan /api en cada controlador y no con setGlobalPrefix: así el 404 de Nest
  // cubre cualquier ruta, también las que no empiezan con /api, y responde en JSON.
  app.useGlobalFilters(new ApiExceptionFilter());
  (app as NestExpressApplication).disable('x-powered-by');
}
