// Rutas HTTP de /api/posts. Toca: la petición, la respuesta y el repositorio.
import { Router } from 'express';

export function createPostsRouter(postsRepository) {
  const router = Router();

  // GET /api/posts: todos los posts, del más antiguo al más nuevo.
  router.get('/', async (req, res) => {
    const posts = await postsRepository.list();
    res.json(posts);
  });

  return router;
}
