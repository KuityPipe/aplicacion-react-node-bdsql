// Módulo de posts: el controlador y el repositorio que usa, armado con el pool de la base.
import { Module } from '@nestjs/common';
import type pg from 'pg';
import { PG_POOL } from '../database/database.module.ts';
import { POSTS_REPOSITORY, PostsController } from './posts.controller.ts';
import { createPostsRepository } from './posts.repository.ts';

@Module({
  controllers: [PostsController],
  providers: [
    {
      provide: POSTS_REPOSITORY,
      useFactory: (pool: pg.Pool) => createPostsRepository(pool),
      inject: [PG_POOL],
    },
  ],
})
export class PostsModule {}
