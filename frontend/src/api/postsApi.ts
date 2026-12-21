// Llamadas HTTP a la API de posts. Toca: fetch y el formato de errores de la API.
const POSTS_URL = '/api/posts';
const CONNECTION_ERROR = 'No se pudo conectar con la API.';

/** Los campos de un post que usa la pantalla. La API también manda createdAt, que la pantalla no muestra. */
export interface Post {
  id: number;
  nombre: string;
  descripcion: string;
}

/** Los datos para crear un post: el id lo genera la base. */
export type PostInput = Omit<Post, 'id'>;

/** Error con un mensaje para mostrar y, si la API respondió, su status (por ejemplo 404). */
export class ApiError extends Error {
  readonly status: number | undefined;

  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

/** Hace la petición y devuelve el JSON. Si algo falla, lanza un ApiError. */
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new ApiError(CONNECTION_ERROR);
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(apiMessage(data) ?? CONNECTION_ERROR, response.status);
  }
  // La API es nuestra y responde con este formato: se confía en el tipo.
  return data as T;
}

/** El mensaje de un cuerpo { error: { message } }, si lo trae. */
function apiMessage(data: unknown): string | undefined {
  if (typeof data !== 'object' || data === null || !('error' in data)) {
    return undefined;
  }
  const { error } = data;
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return typeof error.message === 'string' ? error.message : undefined;
  }
  return undefined;
}

/** GET /api/posts: la lista completa. */
export function fetchAllPosts(): Promise<Post[]> {
  return request<Post[]>(POSTS_URL);
}

/** POST /api/posts: crea un post y devuelve el post creado, con su id. */
export function createPost(input: PostInput): Promise<Post> {
  return request<Post>(POSTS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}

/** DELETE /api/posts/:id: borra un post y devuelve el post borrado. */
export function deletePost(id: number): Promise<Post> {
  return request<Post>(`${POSTS_URL}/${id}`, { method: 'DELETE' });
}
