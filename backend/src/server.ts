// Arranca la API: valida la configuración, conecta a PostgreSQL y escucha el puerto.
import type { Express } from 'express';
import type { Server } from 'node:http';
import pg from 'pg';
import { createApp } from './app.ts';
import { readDbConfig, readPort } from './config.ts';
import { describeError } from './errors.ts';
import { createPostsRepository } from './posts/posts.repository.ts';

/** Escucha el puerto y rechaza si falla, por ejemplo, si ya está en uso. */
function listen(app: Express, port: number): Promise<Server> {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, (error) =>
      error ? reject(error) : resolve(server),
    );
  });
}

/** Comprueba la base y levanta el servidor. Toca: PostgreSQL y el puerto. */
async function start(): Promise<void> {
  const db = readDbConfig();
  const port = readPort();
  const pool = new pg.Pool(db);
  // Sin este listener, si PostgreSQL corta una conexión inactiva, el proceso se cae.
  pool.on('error', (error) => {
    console.error(`Se perdió una conexión con PostgreSQL: ${error.message}`);
  });
  try {
    // Falla al arrancar si la base no responde, y no en la primera petición.
    await pool.query('SELECT 1');
    const app = createApp({ postsRepository: createPostsRepository(pool) });
    await listen(app, port);
    console.log(`API escuchando en http://localhost:${port}`);
  } catch (error) {
    // Cierra las conexiones para que el proceso termine.
    await pool.end();
    throw error;
  }
}

try {
  await start();
} catch (error) {
  console.error(`No se pudo iniciar la API: ${describeError(error)}`);
  process.exitCode = 1;
}
