// Crea la app Express: lectura de JSON, rutas de posts y manejo de errores.
import express, { type Express } from 'express';
import { errorHandler, notFoundHandler } from './errors.ts';
import { createPostsRouter } from './posts/posts.routes.ts';
import type { PostsRepository } from './posts/posts.types.ts';

export interface AppDependencies {
  postsRepository: PostsRepository;
}

/** Recibe el repositorio por parámetro, para poder probar la app sin la base real. */
export function createApp({ postsRepository }: AppDependencies): Express {
  const app = express();
  // No anunciar en las respuestas que el servidor usa Express.
  app.disable('x-powered-by');
  app.use(express.json());
  app.use('/api/posts', createPostsRouter(postsRepository));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
