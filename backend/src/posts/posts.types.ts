// Tipos de un post, compartidos por las rutas, la validación y el repositorio.

/** Un post tal como lo guarda la base y lo devuelve la API. En JSON, createdAt sale como texto ISO 8601. */
export interface Post {
  id: number;
  nombre: string;
  descripcion: string;
  createdAt: Date;
}

/** Un post recién borrado. El borrado es lógico, así que también dice cuándo se borró. */
export interface DeletedPost extends Post {
  deletedAt: Date;
}

/** Los datos para crear un post. El id y las fechas los pone la base. */
export type PostInput = Pick<Post, 'nombre' | 'descripcion'>;

/** Lo que las rutas necesitan del almacenamiento. La base real o un doble de prueba lo cumplen. */
export interface PostsRepository {
  list(): Promise<Post[]>;
  create(input: PostInput): Promise<Post>;
  remove(id: number): Promise<DeletedPost | null>;
}
