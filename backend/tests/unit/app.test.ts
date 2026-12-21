// Capa HTTP: rutas, códigos de estado y formato de errores, con un repositorio en memoria (sin PostgreSQL).
// Son los mismos tests de la versión con Express: la migración a NestJS no cambió el contrato.
import request, { type Response } from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  Post,
  PostInput,
  PostsRepository,
} from '../../src/posts/posts.types.ts';
import { createTestApp, type TestApp } from '../create-test-app.ts';

/** Doble de prueba: se comporta como la base, pero guarda los posts en un arreglo. */
function createFakeRepository(initial: Post[]) {
  const posts = [...initial];
  let nextId = Math.max(0, ...posts.map((post) => post.id)) + 1;
  const repository = {
    list: vi.fn(() => Promise.resolve([...posts])),
    create: vi.fn((input: PostInput) => {
      const post = { id: nextId++, ...input };
      posts.push(post);
      return Promise.resolve(post);
    }),
    remove: vi.fn((id: number) => {
      const index = posts.findIndex((post) => post.id === id);
      const [removed] = index === -1 ? [] : posts.splice(index, 1);
      return Promise.resolve(removed ?? null);
    }),
  } satisfies PostsRepository;
  return repository;
}

const seed: Post[] = [
  { id: 1, nombre: 'POST 1', descripcion: 'Hola como estaán' },
  { id: 2, nombre: 'POST 2', descripcion: 'Hola como estaánsss' },
];

interface ErrorBody {
  error: { code: string; message: string };
}

/** El error de una respuesta, con tipo: supertest entrega body como any. */
function errorOf(response: Response): ErrorBody['error'] {
  return (response.body as ErrorBody).error;
}

let repository: ReturnType<typeof createFakeRepository>;
let checkDatabase: () => Promise<void>;
let testApp: TestApp;

beforeEach(async () => {
  repository = createFakeRepository(seed);
  checkDatabase = vi.fn(() => Promise.resolve());
  testApp = await createTestApp({ postsRepository: repository, checkDatabase });
});

afterEach(() => testApp.app.close());

describe('GET /api/posts', () => {
  it('responde 200 con todos los posts en JSON', async () => {
    const response = await request(testApp.server).get('/api/posts');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual(seed);
  });

  it('no anuncia que el servidor usa Express (NestJS corre sobre Express)', async () => {
    const response = await request(testApp.server).get('/api/posts');

    expect(response.headers['x-powered-by']).toBeUndefined();
  });
});

describe('POST /api/posts', () => {
  it('responde 201 con el post creado, ya sin espacios en los bordes', async () => {
    const response = await request(testApp.server)
      .post('/api/posts')
      .send({ nombre: '  Nuevo ', descripcion: 'Texto' });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: 3,
      nombre: 'Nuevo',
      descripcion: 'Texto',
    });
    expect(repository.create).toHaveBeenCalledWith({
      nombre: 'Nuevo',
      descripcion: 'Texto',
    });
  });

  it('responde 400 y no guarda nada si los datos no son válidos', async () => {
    const response = await request(testApp.server)
      .post('/api/posts')
      .send({ nombre: '', descripcion: 'Texto' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'El campo nombre es obligatorio.',
      },
    });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('responde 400 si el JSON está mal formado', async () => {
    const response = await request(testApp.server)
      .post('/api/posts')
      .set('Content-Type', 'application/json')
      .send('{"nombre": ');

    expect(response.status).toBe(400);
    expect(errorOf(response)).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'El cuerpo de la petición no es válido.',
    });
  });

  it('responde 413 si el cuerpo supera el límite de 100 kB', async () => {
    const response = await request(testApp.server)
      .post('/api/posts')
      .send({ nombre: 'a', descripcion: 'x'.repeat(110_000) });

    expect(response.status).toBe(413);
    expect(errorOf(response).code).toBe('VALIDATION_ERROR');
  });

  it('trata un cuerpo que no es JSON como si no trajera campos', async () => {
    const response = await request(testApp.server)
      .post('/api/posts')
      .set('Content-Type', 'text/plain')
      .send('nombre=Hola');

    expect(response.status).toBe(400);
    expect(errorOf(response).message).toBe('El campo nombre es obligatorio.');
  });
});

describe('DELETE /api/posts/:id', () => {
  it('responde 200 con el post borrado', async () => {
    const response = await request(testApp.server).delete('/api/posts/2');

    expect(response.status).toBe(200);
    expect(response.body).toEqual(seed[1]);
  });

  it('responde 404 si el post no existe', async () => {
    const response = await request(testApp.server).delete('/api/posts/99');

    expect(response.status).toBe(404);
    expect(errorOf(response)).toEqual({
      code: 'NOT_FOUND',
      message: 'El post no existe.',
    });
  });

  it('responde 400 si el id no es un entero positivo, sin consultar el repositorio', async () => {
    const response = await request(testApp.server).delete('/api/posts/abc');

    expect(response.status).toBe(400);
    expect(repository.remove).not.toHaveBeenCalled();
  });
});

describe('errores generales', () => {
  it('responde 404 en una ruta que no existe', async () => {
    const response = await request(testApp.server).get('/api/nada');

    expect(response.status).toBe(404);
    expect(errorOf(response).message).toBe('La ruta no existe.');
  });

  it('responde 404 en JSON también fuera de /api', async () => {
    const response = await request(testApp.server).get('/nada');

    expect(response.status).toBe(404);
    expect(errorOf(response).code).toBe('NOT_FOUND');
  });

  it('responde 404 con un método no soportado', async () => {
    const response = await request(testApp.server).put('/api/posts/1').send({});

    expect(response.status).toBe(404);
  });

  it('responde 500 sin mostrar el detalle interno al cliente', async () => {
    repository.list.mockRejectedValueOnce(
      new Error('password authentication failed for user "postgres"'),
    );
    // El error se registra con console.error; aquí se silencia para no ensuciar la salida.
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await request(testApp.server).get('/api/posts');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor.' },
    });
    expect(JSON.stringify(response.body)).not.toContain('password');
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});

describe('GET /api/health', () => {
  it('responde 200 si la base responde', async () => {
    const response = await request(testApp.server).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('responde 503 si la base no responde', async () => {
    vi.mocked(checkDatabase).mockRejectedValueOnce(new Error('ECONNREFUSED'));

    const response = await request(testApp.server).get('/api/health');

    expect(response.status).toBe(503);
    expect(errorOf(response)).toEqual({
      code: 'SERVICE_UNAVAILABLE',
      message: 'La base de datos no responde.',
    });
  });
});
