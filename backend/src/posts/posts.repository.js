// Consultas SQL de la tabla posts. Toca: PostgreSQL mediante el pool.
export function createPostsRepository(pool) {
  return {
    /** Todos los posts, ordenados por id: del más antiguo al más nuevo. */
    async list() {
      const { rows } = await pool.query(
        'SELECT id, nombre, descripcion FROM posts ORDER BY id',
      );
      return rows;
    },
  };
}
