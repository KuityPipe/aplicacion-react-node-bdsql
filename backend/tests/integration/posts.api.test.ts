// La API completa contra PostgreSQL real: lo que se guarda, lo que se devuelve y lo que la base rechaza.
import pg from 'pg';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ensureRoleAndDatabase, resetDatabase } from '../../src/db/setup.ts';
import { createTestApp, type TestApp } from '../create-test-app.ts';
import { testDatabase } from './test-db.ts';

const { db, admin } = testDatabase();
const pool = new pg.Pool(db);
// La app completa de Nest (repositorio, salud y filtro de errores reales), con el pool de la base de pruebas.
let testApp: TestApp;

beforeAll(async () => {
  testApp = await createTestApp({ pool });
});

/** Un post como lo devuelve la API en JSON: las fechas llegan como texto ISO 8601. */
interface ApiPost {
  id: number;
  nombre: string;
  descripcion: string;
  createdAt: string;
  deletedAt?: string;
}

/** Una fila de la tabla, con las fechas como texto para compararlas con la API. */
interface PostRow extends Omit<ApiPost, 'deletedAt'> {
  deletedAt: string | null;
}

/** Los 5 posts de seed.sql: id, nombre y fecha de creación en UTC. */
const SEED = [
  [1, 'Pirámide de pruebas en la práctica', '2026-11-03T12:10:00.000Z'],
  [2, 'Selectores resistentes en Playwright', '2026-11-10T21:45:00.000Z'],
  [3, 'Tests flaky: un síntoma, no un castigo', '2026-11-17T15:30:00.000Z'],
  [4, 'Contratos de API con pytest', '2026-11-24T11:05:00.000Z'],
  [5, 'Cobertura no es calidad', '2026-12-01T19:20:00.000Z'],
] as const;

/** Lee la tabla directo, sin pasar por la API y con los borrados incluidos, para comprobar qué quedó guardado. */
async function rowsInDatabase(): Promise<PostRow[]> {
  const { rows } = await pool.query(
    'SELECT id, nombre, descripcion, created_at AS "createdAt", deleted_at AS "deletedAt" FROM posts ORDER BY id',
  );
  // JSON.stringify deja las fechas como las serializa la API.
  return JSON.parse(JSON.stringify(rows)) as PostRow[];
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

/** Crea un post por la API. */
function createPost(nombre: string, descripcion: string) {
  return request(testApp.server)
    .post('/api/posts')
    .send({ nombre, descripcion });
}

// Cada test parte de la tabla recién creada con los 5 posts de prueba.
beforeEach(() => resetDatabase(db));
// app.close() también cierra el pool, en el hook de apagado del módulo de la base.
afterAll(() => testApp.app.close());

describe('GET /api/posts', () => {
  it('devuelve los 5 posts de prueba del más antiguo al más nuevo, con su fecha de creación', async () => {
    const response = await request(testApp.server).get('/api/posts');

    expect(response.status).toBe(200);
    const posts = response.body as ApiPost[];
    expect(posts.map((post) => [post.id, post.nombre, post.createdAt])).toEqual(
      SEED,
    );
    for (const post of posts) {
      expect(Object.keys(post).sort()).toEqual([
        'createdAt',
        'descripcion',
        'id',
        'nombre',
      ]);
    }
  });
});

describe('POST /api/posts', () => {
  it('guarda el post y lo devuelve con el id y la fecha que generó la base', async () => {
    const response = await createPost('  Nuevo  ', 'Texto');

    expect(response.status).toBe(201);
    const post = response.body as ApiPost;
    expect(post).toEqual({
      id: 6,
      nombre: 'Nuevo',
      descripcion: 'Texto',
      createdAt: expect.any(String) as unknown,
    });
    // La fecha la pone la base al insertar: tiene que ser de recién.
    expect(Date.now() - Date.parse(post.createdAt)).toBeLessThan(60_000);
    expect((await rowsInDatabase()).at(-1)).toEqual({
      ...post,
      deletedAt: null,
    });
  });

  it('guarda tildes y emojis sin alterarlos', async () => {
    const post = { nombre: 'Canción ñandú 🎵', descripcion: '¿Qué tal? 😀' };

    const response = await createPost(post.nombre, post.descripcion);

    expect(response.body).toMatchObject(post);
    expect((await rowsInDatabase()).at(-1)).toMatchObject(post);
  });

  it('guarda un intento de inyección SQL como texto, sin ejecutarlo', async () => {
    const nombre = "x'); DROP TABLE posts; --";

    const response = await createPost(nombre, 'inyección');

    expect(response.status).toBe(201);
    const rows = await rowsInDatabase();
    expect(rows).toHaveLength(6);
    expect(rows.at(-1)?.nombre).toBe(nombre);
  });

  it('acepta los largos máximos de la API, que coinciden con las columnas', async () => {
    const post = { nombre: 'n'.repeat(100), descripcion: 'd'.repeat(500) };

    const response = await createPost(post.nombre, post.descripcion);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject(post);
  });

  it('no guarda nada si la validación falla', async () => {
    const response = await createPost('n'.repeat(101), 'x');

    expect(response.status).toBe(400);
    expect(await rowsInDatabase()).toHaveLength(5);
  });

  it('responde 409 si el nombre ya existe, sin distinguir mayúsculas ni espacios', async () => {
    const response = await createPost('  COBERTURA no es CALIDAD ', 'Otra');

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: { code: 'CONFLICT', message: 'Ya existe un post con ese nombre.' },
    });
    expect(await rowsInDatabase()).toHaveLength(5);
  });

  it('responde 409 si la descripción ya existe', async () => {
    const response = await createPost(
      'Otro nombre',
      'BUSCAR POR ROL Y POR ETIQUETA EN VEZ DE CLASES CSS: así los tests sobreviven a un cambio de diseño.',
    );

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: 'CONFLICT',
        message: 'Ya existe un post con esa descripción.',
      },
    });
  });

  it('permite volver a usar el nombre y la descripción de un post borrado', async () => {
    const [original] = (await rowsInDatabase()) as [PostRow];
    await request(testApp.server).delete(`/api/posts/${original.id}`);

    const response = await createPost(original.nombre, original.descripcion);

    expect(response.status).toBe(201);
  });
});

describe('DELETE /api/posts/:id', () => {
  it('lo marca como borrado, lo devuelve con su fecha de borrado y deja de listarlo', async () => {
    const response = await request(testApp.server).delete('/api/posts/1');

    expect(response.status).toBe(200);
    const deleted = response.body as ApiPost;
    expect(deleted).toEqual({
      id: 1,
      nombre: SEED[0][1],
      descripcion: expect.any(String) as unknown,
      createdAt: SEED[0][2],
      deletedAt: expect.any(String) as unknown,
    });
    const list = await request(testApp.server).get('/api/posts');
    expect((list.body as ApiPost[]).map((post) => post.id)).toEqual([
      2, 3, 4, 5,
    ]);
    // Borrado lógico: la fila sigue en la tabla, con la fecha de borrado.
    const [row] = await rowsInDatabase();
    expect(row?.deletedAt).toBe(deleted.deletedAt);
  });

  it('responde 404 si se borra dos veces el mismo post', async () => {
    await request(testApp.server).delete('/api/posts/3');

    const response = await request(testApp.server).delete('/api/posts/3');

    expect(response.status).toBe(404);
  });

  it('no reutiliza el id de un post borrado', async () => {
    await request(testApp.server).delete('/api/posts/5');

    const response = await createPost('Otro', 'Texto');

    // IDENTITY usa una secuencia: los ids nunca se reutilizan.
    expect((response.body as ApiPost).id).toBe(6);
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

  it('rechaza un nombre repetido aunque no pase por la API', async () => {
    const code = await pgErrorCode(
      'INSERT INTO posts (nombre, descripcion) VALUES ($1, $2)',
      [' contratos de api con PYTEST', 'x'],
    );

    // 23505: se violó un índice único.
    expect(code).toBe('23505');
  });

  it('rechaza una fecha de borrado anterior a la de creación', async () => {
    const code = await pgErrorCode(
      "UPDATE posts SET deleted_at = created_at - interval '1 second' WHERE id = $1",
      [1],
    );

    expect(code).toBe('23514');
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
