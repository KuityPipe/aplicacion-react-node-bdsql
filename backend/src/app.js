// Crea la app Express: lectura de JSON, rutas de posts y manejo de errores.
import express from 'express';
import { errorHandler, notFoundHandler } from './errors.js';
import { createPostsRouter } from './posts/posts.routes.js';

/** Recibe el repositorio por parámetro, para poder probar la app sin la base real. */
export function createApp({ postsRepository }) {
  const app = express();
  // No anunciar en las respuestas que el servidor usa Express.
  app.disable('x-powered-by');
  app.use(express.json());
  app.use('/api/posts', createPostsRouter(postsRepository));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
