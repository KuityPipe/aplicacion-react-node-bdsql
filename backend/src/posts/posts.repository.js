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

    /** Inserta un post y lo devuelve con su id. Los valores viajan como parámetros, nunca dentro del SQL. */
    async create({ nombre, descripcion }) {
      const { rows } = await pool.query(
        'INSERT INTO posts (nombre, descripcion) VALUES ($1, $2) RETURNING id, nombre, descripcion',
        [nombre, descripcion],
      );
      return rows[0];
    },

    /** Borra un post y lo devuelve; si no existía, devuelve null. */
    async remove(id) {
      const { rows } = await pool.query(
        'DELETE FROM posts WHERE id = $1 RETURNING id, nombre, descripcion',
        [id],
      );
      return rows[0] ?? null;
    },
  };
}
