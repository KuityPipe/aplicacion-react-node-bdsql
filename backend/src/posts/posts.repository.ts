// Consultas SQL de la tabla posts. Toca: PostgreSQL mediante el pool.
import type { Pool } from 'pg';
import { AppError, codeOf } from '../errors.ts';
import type { DeletedPost, Post, PostsRepository } from './posts.types.ts';

/** Las columnas de un post, con los nombres en camelCase que usa la API. */
const POST_COLUMNS = 'id, nombre, descripcion, created_at AS "createdAt"';

/** El mensaje para cada índice único de schema.sql. PostgreSQL dice cuál se violó. */
const CONFLICT_MESSAGES: Partial<Record<string, string>> = {
  posts_nombre_unique: 'Ya existe un post con ese nombre.',
  posts_descripcion_unique: 'Ya existe un post con esa descripción.',
};

/**
 * Traduce una violación de unicidad de PostgreSQL (código 23505) a un error 409 de la API.
 * La llama create. Devuelve undefined si el error es de otro tipo, para que siga su camino.
 */
export function conflictFrom(error: unknown): AppError | undefined {
  if (codeOf(error) !== '23505') {
    return undefined;
  }
  const constraint =
    typeof error === 'object' && error !== null && 'constraint' in error
      ? error.constraint
      : undefined;
  const message =
    typeof constraint === 'string' ? CONFLICT_MESSAGES[constraint] : undefined;
  return message ? new AppError(409, 'CONFLICT', message) : undefined;
}

export function createPostsRepository(pool: Pool): PostsRepository {
  return {
    /** Los posts activos (sin borrar), del más antiguo al más nuevo por fecha de creación. */
    async list() {
      const { rows } = await pool.query<Post>(
        `SELECT ${POST_COLUMNS} FROM posts WHERE deleted_at IS NULL ORDER BY created_at, id`,
      );
      return rows;
    },

    /**
     * Inserta un post y lo devuelve con su id y su fecha de creación. Los valores viajan como
     * parámetros, nunca dentro del SQL. Lanza un AppError 409 si el nombre o la descripción ya existen.
     */
    async create({ nombre, descripcion }) {
      try {
        const { rows } = await pool.query<Post>(
          `INSERT INTO posts (nombre, descripcion) VALUES ($1, $2) RETURNING ${POST_COLUMNS}`,
          [nombre, descripcion],
        );
        // RETURNING siempre trae la fila insertada; el if solo convence a TypeScript.
        const post = rows[0];
        if (!post) {
          throw new Error('El INSERT no devolvió el post creado.');
        }
        return post;
      } catch (error) {
        // La unicidad la garantiza la base: revisar antes con un SELECT dejaría pasar dos inserciones simultáneas.
        throw conflictFrom(error) ?? error;
      }
    },

    /** Borrado lógico: marca el post con la fecha de borrado y lo devuelve. Si no existía o ya estaba borrado, devuelve null. */
    async remove(id) {
      const { rows } = await pool.query<DeletedPost>(
        `UPDATE posts SET deleted_at = now() WHERE id = $1 AND deleted_at IS NULL RETURNING ${POST_COLUMNS}, deleted_at AS "deletedAt"`,
        [id],
      );
      return rows[0] ?? null;
    },
  };
}
