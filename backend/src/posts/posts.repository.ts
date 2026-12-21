// Consultas SQL de la tabla posts. Toca: PostgreSQL mediante el pool.
import type { Pool } from 'pg';
import type { Post, PostsRepository } from './posts.types.ts';

export function createPostsRepository(pool: Pool): PostsRepository {
  return {
    /** Todos los posts, ordenados por id: del más antiguo al más nuevo. */
    async list() {
      const { rows } = await pool.query<Post>(
        'SELECT id, nombre, descripcion FROM posts ORDER BY id',
      );
      return rows;
    },

    /** Inserta un post y lo devuelve con su id. Los valores viajan como parámetros, nunca dentro del SQL. */
    async create({ nombre, descripcion }) {
      const { rows } = await pool.query<Post>(
        'INSERT INTO posts (nombre, descripcion) VALUES ($1, $2) RETURNING id, nombre, descripcion',
        [nombre, descripcion],
      );
      // RETURNING siempre trae la fila insertada; el if solo convence a TypeScript.
      const post = rows[0];
      if (!post) {
        throw new Error('El INSERT no devolvió el post creado.');
      }
      return post;
    },

    /** Borra un post y lo devuelve; si no existía, devuelve null. */
    async remove(id) {
      const { rows } = await pool.query<Post>(
        'DELETE FROM posts WHERE id = $1 RETURNING id, nombre, descripcion',
        [id],
      );
      return rows[0] ?? null;
    },
  };
}
