// Rutas HTTP de /api/posts. Toca: la petición, la respuesta y el repositorio.
import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Post,
} from '@nestjs/common';
import { AppError } from '../errors.ts';
import { PostIdPipe, PostInputPipe } from './posts.pipes.ts';
import type {
  Post as PostEntity,
  PostInput,
  PostsRepository,
} from './posts.types.ts';

export const POSTS_REPOSITORY = Symbol('POSTS_REPOSITORY');

@Controller('api/posts')
export class PostsController {
  private readonly repository: PostsRepository;

  constructor(@Inject(POSTS_REPOSITORY) repository: PostsRepository) {
    this.repository = repository;
  }

  /** GET /api/posts: todos los posts, del más antiguo al más nuevo. */
  @Get()
  list(): Promise<PostEntity[]> {
    return this.repository.list();
  }

  /** POST /api/posts: valida, crea y responde 201 (lo que Nest responde a un POST) con el post creado. */
  @Post()
  create(@Body(PostInputPipe) input: PostInput): Promise<PostEntity> {
    return this.repository.create(input);
  }

  /** DELETE /api/posts/:id: borra y responde 200 con el post borrado. */
  @Delete(':id')
  async remove(@Param('id', PostIdPipe) id: number): Promise<PostEntity> {
    const post = await this.repository.remove(id);
    if (!post) {
      throw new AppError(404, 'NOT_FOUND', 'El post no existe.');
    }
    return post;
  }
}
