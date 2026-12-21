// Arranca la API: valida la configuración, conecta a PostgreSQL y escucha el puerto.
import type { Express } from 'express';
import type { Server } from 'node:http';
import pg from 'pg';
import { createApp } from './app.ts';
import { describeError } from './errors.ts';
import { createPostsRepository } from './posts/posts.repository.ts';

const REQUIRED_VARS = [
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
] as const;

/** Arma la configuración desde las variables de entorno. Toca: process.env. */
function readConfig() {
  const missing = REQUIRED_VARS.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    throw new Error(`Faltan variables en backend/.env: ${missing.join(', ')}`);
  }
  return {
    port: Number(process.env.PORT ?? 3000),
    db: {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    },
  };
}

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
  const config = readConfig();
  const pool = new pg.Pool(config.db);
  // Sin este listener, si PostgreSQL corta una conexión inactiva, el proceso se cae.
  pool.on('error', (error) => {
    console.error(`Se perdió una conexión con PostgreSQL: ${error.message}`);
  });
  try {
    // Falla al arrancar si la base no responde, y no en la primera petición.
    await pool.query('SELECT 1');
    const app = createApp({ postsRepository: createPostsRepository(pool) });
    await listen(app, config.port);
    console.log(`API escuchando en http://localhost:${config.port}`);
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
