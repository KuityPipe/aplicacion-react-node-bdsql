// Rutas HTTP de /api/posts. Toca: la petición, la respuesta y el repositorio.
import { Router } from 'express';
import { AppError } from '../errors.ts';
import type { PostsRepository } from './posts.types.ts';
import { validatePostId, validatePostInput } from './posts.validation.ts';

export function createPostsRouter(postsRepository: PostsRepository): Router {
  const router = Router();

  // GET /api/posts: todos los posts, del más antiguo al más nuevo.
  router.get('/', async (_req, res) => {
    const posts = await postsRepository.list();
    res.json(posts);
  });

  // POST /api/posts: valida, crea y responde 201 con el post creado.
  router.post('/', async (req, res) => {
    const input = validatePostInput(req.body);
    const post = await postsRepository.create(input);
    res.status(201).json(post);
  });

  // DELETE /api/posts/:id: borra y responde 200 con el post borrado.
  router.delete('/:id', async (req, res) => {
    const id = validatePostId(req.params.id);
    const post = await postsRepository.remove(id);
    if (!post) {
      throw new AppError(404, 'NOT_FOUND', 'El post no existe.');
    }
    res.json(post);
  });

  return router;
}
