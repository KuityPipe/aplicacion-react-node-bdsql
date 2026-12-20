// Rutas HTTP de /api/posts. Toca: la petición, la respuesta y el repositorio.
import { Router } from 'express';
import { validatePostInput } from './posts.validation.js';

export function createPostsRouter(postsRepository) {
  const router = Router();

  // GET /api/posts: todos los posts, del más antiguo al más nuevo.
  router.get('/', async (req, res) => {
    const posts = await postsRepository.list();
    res.json(posts);
  });

  // POST /api/posts: valida, crea y responde 201 con el post creado.
  router.post('/', async (req, res) => {
    const input = validatePostInput(req.body);
    const post = await postsRepository.create(input);
    res.status(201).json(post);
  });

  return router;
}
