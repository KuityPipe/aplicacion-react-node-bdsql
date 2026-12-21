// Tipos de un post, compartidos por las rutas, la validación y el repositorio.

/** Un post tal como lo guarda la base y lo devuelve la API. */
export interface Post {
  id: number;
  nombre: string;
  descripcion: string;
}

/** Los datos para crear un post: todo menos el id, que lo genera la base. */
export type PostInput = Omit<Post, 'id'>;

/** Lo que las rutas necesitan del almacenamiento. La base real o un doble de prueba lo cumplen. */
export interface PostsRepository {
  list(): Promise<Post[]>;
  create(input: PostInput): Promise<Post>;
  remove(id: number): Promise<Post | null>;
}
