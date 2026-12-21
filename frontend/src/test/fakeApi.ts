// API falsa en memoria: reemplaza a fetch, responde como la API real y cuenta las llamadas.
import { vi } from 'vitest';
import type { Post, PostInput } from '../api/postsApi.ts';

type Responder = () => Response | Promise<Response>;

/** Una respuesta JSON como las de la API. */
export function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** El cuerpo de error de la API. */
export function apiError(status: number, code: string, message: string) {
  return json(status, { error: { code, message } });
}

export function createFakeApi(initial: Post[] = []) {
  let posts = [...initial];
  let nextId = Math.max(0, ...posts.map((post) => post.id)) + 1;
  const calls: string[] = [];
  // Respuestas programadas para la próxima petición de cierto tipo (un error, una demora).
  const scheduled = new Map<string, Responder>();

  /** Responde como la API real según el método y la ruta. */
  function respond(method: string, url: string, body: unknown): Response {
    if (method === 'GET' && url === '/api/posts') {
      return json(200, posts);
    }
    if (method === 'POST' && url === '/api/posts') {
      const post = { id: nextId++, ...(body as PostInput) };
      posts.push(post);
      return json(201, post);
    }
    const id = Number(url.split('/').at(-1));
    const found = posts.find((post) => post.id === id);
    if (method === 'DELETE' && found) {
      posts = posts.filter((post) => post.id !== id);
      return json(200, found);
    }
    return apiError(404, 'NOT_FOUND', 'El post no existe.');
  }

  const fetch = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    const url =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.pathname
          : input.url;
    calls.push(`${method} ${url}`);
    // DELETE /api/posts/3 y DELETE /api/posts/7 cuentan como el mismo tipo de petición.
    const kind = `${method} ${url.replace(/\/\d+$/, '/:id')}`;
    const scheduledResponse = scheduled.get(kind);
    if (scheduledResponse) {
      scheduled.delete(kind);
      return Promise.resolve(scheduledResponse());
    }
    const body: unknown =
      typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    return Promise.resolve(respond(method, url, body));
  });

  return {
    fetch,
    /** Cuántas veces se hizo exactamente esa llamada, por ejemplo 'GET /api/posts'. */
    count: (call: string) => calls.filter((made) => made === call).length,
    /** Todas las llamadas, en orden. */
    calls: () => [...calls],
    /** La próxima petición de ese tipo ('DELETE /api/posts/:id') responde con responder. */
    nextResponse(kind: string, responder: Responder) {
      scheduled.set(kind, responder);
    },
  };
}

export type FakeApi = ReturnType<typeof createFakeApi>;
