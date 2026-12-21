// La API completa contra PostgreSQL real: lo que se guarda, lo que se devuelve y lo que la base rechaza.
import pg from 'pg';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ensureRoleAndDatabase, resetDatabase } from '../../src/db/setup.ts';
import type { Post } from '../../src/posts/posts.types.ts';
import { createTestApp, type TestApp } from '../create-test-app.ts';
import { testDatabase } from './test-db.ts';

const { db, admin } = testDatabase();
const pool = new pg.Pool(db);
// La app completa de Nest (repositorio, salud y filtro de errores reales), con el pool de la base de pruebas.
let testApp: TestApp;

beforeAll(async () => {
  testApp = await createTestApp({ pool });
});

/** Lee la tabla directo, sin pasar por la API, para comprobar qué quedó guardado. */
async function rowsInDatabase(): Promise<Post[]> {
  const { rows } = await pool.query<Post>(
    'SELECT id, nombre, descripcion FROM posts ORDER BY id',
  );
  return rows;
}

/** El código de error de PostgreSQL de una consulta que se espera que falle. */
async function pgErrorCode(sql: string, values: unknown[]): Promise<string> {
  try {
    await pool.query(sql, values);
  } catch (error) {
    return (error as { code: string }).code;
  }
  throw new Error('Se esperaba que la consulta fallara.');
}

// Cada test parte de la tabla recién creada con los 5 posts de prueba.
beforeEach(() => resetDatabase(db));
// app.close() también cierra el pool, en el hook de apagado del módulo de la base.
afterAll(() => testApp.app.close());

describe('GET /api/posts', () => {
  it('devuelve los 5 posts de prueba en orden de id', async () => {
    const response = await request(testApp.server).get('/api/posts');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      { id: 1, nombre: 'POST 1', descripcion: 'Hola como estaán' },
      { id: 2, nombre: 'POST 2', descripcion: 'Hola como estaánsss' },
      { id: 3, nombre: 'POST 2', descripcion: 'Hola como estaánsss' },
      { id: 4, nombre: 'POST 2', descripcion: 'Hola como estaánsss' },
      { id: 5, nombre: 'POST 2', descripcion: 'Hola como estaánsss' },
    ]);
  });
});

describe('POST /api/posts', () => {
  it('guarda el post y lo devuelve con el id que generó la base', async () => {
    const response = await request(testApp.server)
      .post('/api/posts')
      .send({ nombre: '  Nuevo  ', descripcion: 'Texto' });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: 6,
      nombre: 'Nuevo',
      descripcion: 'Texto',
    });
    expect((await rowsInDatabase()).at(-1)).toEqual(response.body);
  });

  it('guarda tildes y emojis sin alterarlos', async () => {
    const post = { nombre: 'Canción ñandú 🎵', descripcion: '¿Qué tal? 😀' };

    const response = await request(testApp.server)
      .post('/api/posts')
      .send(post);

    expect(response.body).toMatchObject(post);
    expect((await rowsInDatabase()).at(-1)).toMatchObject(post);
  });

  it('guarda un intento de inyección SQL como texto, sin ejecutarlo', async () => {
    const nombre = "x'); DROP TABLE posts; --";

    const response = await request(testApp.server)
      .post('/api/posts')
      .send({ nombre, descripcion: 'inyección' });

    expect(response.status).toBe(201);
    const rows = await rowsInDatabase();
    expect(rows).toHaveLength(6);
    expect(rows.at(-1)?.nombre).toBe(nombre);
  });

  it('acepta los largos máximos de la API, que coinciden con las columnas', async () => {
    const post = { nombre: 'n'.repeat(100), descripcion: 'd'.repeat(500) };

    const response = await request(testApp.server)
      .post('/api/posts')
      .send(post);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject(post);
  });

  it('no guarda nada si la validación falla', async () => {
    const response = await request(testApp.server)
      .post('/api/posts')
      .send({ nombre: 'n'.repeat(101), descripcion: 'x' });

    expect(response.status).toBe(400);
    expect(await rowsInDatabase()).toHaveLength(5);
  });
});

describe('DELETE /api/posts/:id', () => {
  it('borra el post, lo devuelve y ya no aparece en la lista', async () => {
    const response = await request(testApp.server).delete('/api/posts/1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: 1,
      nombre: 'POST 1',
      descripcion: 'Hola como estaán',
    });
    const list = await request(testApp.server).get('/api/posts');
    expect((list.body as Post[]).map((post) => post.id)).toEqual([2, 3, 4, 5]);
  });

  it('responde 404 si se borra dos veces el mismo post', async () => {
    await request(testApp.server).delete('/api/posts/3');

    const response = await request(testApp.server).delete('/api/posts/3');

    expect(response.status).toBe(404);
  });

  it('no reutiliza el id de un post borrado', async () => {
    await request(testApp.server).delete('/api/posts/5');

    const response = await request(testApp.server)
      .post('/api/posts')
      .send({ nombre: 'Otro', descripcion: 'Texto' });

    // IDENTITY usa una secuencia: el 5 no vuelve a usarse, aunque quede un hueco.
    expect((response.body as Post).id).toBe(6);
  });
});

describe('restricciones de la base (defensa en profundidad)', () => {
  it('rechaza un nombre con solo espacios en blanco aunque no pase por la API', async () => {
    const code = await pgErrorCode(
      'INSERT INTO posts (nombre, descripcion) VALUES ($1, $2)',
      ['\t \n', 'x'],
    );

    // 23514: se violó un CHECK.
    expect(code).toBe('23514');
  });

  it('rechaza un nombre de más de 100 caracteres aunque no pase por la API', async () => {
    const code = await pgErrorCode(
      'INSERT INTO posts (nombre, descripcion) VALUES ($1, $2)',
      ['n'.repeat(101), 'x'],
    );

    // 22001: el valor no cabe en varchar(100).
    expect(code).toBe('22001');
  });
});

describe('GET /api/health', () => {
  it('responde 200 con la base real', async () => {
    const response = await request(testApp.server).get('/api/health');

    expect(response.status).toBe(200);
  });
});

describe('preparación de la base (db:setup)', () => {
  it('se puede correr dos veces seguidas sin error: es idempotente', async () => {
    await ensureRoleAndDatabase(db, admin);
    await ensureRoleAndDatabase(db, admin);
    await resetDatabase(db);

    expect(await rowsInDatabase()).toHaveLength(5);
  });
});
