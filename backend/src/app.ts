// Crea la app Express: lectura de JSON, salud, rutas de posts y manejo de errores.
import express, { type Express } from 'express';
import { AppError, errorHandler, notFoundHandler } from './errors.ts';
import { createPostsRouter } from './posts/posts.routes.ts';
import type { PostsRepository } from './posts/posts.types.ts';

export interface AppDependencies {
  postsRepository: PostsRepository;
  /** Resuelve si la base responde y lanza si no. */
  checkDatabase: () => Promise<void>;
}

/** Recibe sus dependencias por parámetro, para poder probar la app sin la base real. */
export function createApp({
  postsRepository,
  checkDatabase,
}: AppDependencies): Express {
  const app = express();
  // No anunciar en las respuestas que el servidor usa Express.
  app.disable('x-powered-by');
  app.use(express.json());

  // GET /api/health: 200 si la API y la base responden. Lo usan Docker y Playwright para saber cuándo está lista.
  app.get('/api/health', async (_req, res) => {
    try {
      await checkDatabase();
    } catch {
      throw new AppError(
        503,
        'SERVICE_UNAVAILABLE',
        'La base de datos no responde.',
      );
    }
    res.json({ status: 'ok' });
  });

  app.use('/api/posts', createPostsRouter(postsRepository));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
