// Llamadas HTTP a la API de posts. Toca: fetch y el formato de errores de la API.
const POSTS_URL = '/api/posts';

/** Hace la petición y devuelve el JSON. Si algo falla, lanza un Error con un mensaje para mostrar. */
async function request(url, options) {
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new Error('No se pudo conectar con la API.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(
      data?.error?.message ?? 'No se pudo conectar con la API.',
    );
    // El status permite distinguir casos, como un 404 al borrar.
    error.status = response.status;
    throw error;
  }
  return data;
}

/** GET /api/posts: la lista completa. */
export function fetchAllPosts() {
  return request(POSTS_URL);
}

/** POST /api/posts: crea un post y devuelve el post creado, con su id. */
export function createPost(input) {
  return request(POSTS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}

/** DELETE /api/posts/:id: borra un post y devuelve el post borrado. */
export function deletePost(id) {
  return request(`${POSTS_URL}/${id}`, { method: 'DELETE' });
}
