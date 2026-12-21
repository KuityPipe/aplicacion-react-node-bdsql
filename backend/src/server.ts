// Arranca la API: valida la configuración, conecta a PostgreSQL, escucha el puerto y se apaga en orden.
import type { Express } from 'express';
import type { Server } from 'node:http';
import pg from 'pg';
import { createApp } from './app.ts';
import { readDbConfig, readPort } from './config.ts';
import { describeError } from './errors.ts';
import { createPostsRepository } from './posts/posts.repository.ts';

// Si el apagado ordenado no termina en este tiempo, se fuerza la salida.
const SHUTDOWN_TIMEOUT_MS = 10_000;

/** Escucha el puerto y rechaza si falla, por ejemplo, si ya está en uso. */
function listen(app: Express, port: number): Promise<Server> {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, (error) =>
      error ? reject(error) : resolve(server),
    );
  });
}

/**
 * Ante Ctrl+C (SIGINT) o docker stop (SIGTERM): deja de aceptar conexiones,
 * espera las peticiones en curso y cierra el pool. Toca: el servidor, el pool y el proceso.
 */
function closeOnSignals(server: Server, pool: pg.Pool): void {
  const shutdown = (signal: NodeJS.Signals) => {
    console.log(`${signal} recibido: cerrando la API…`);
    // unref: este temporizador no mantiene vivo el proceso si todo cierra antes.
    setTimeout(() => {
      console.error('El cierre tardó demasiado: se fuerza la salida.');
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS).unref();

    server.close(() => {
      pool.end().then(
        () => console.log('API cerrada.'),
        (error: unknown) => {
          console.error(`Error al cerrar el pool: ${describeError(error)}`);
          process.exitCode = 1;
        },
      );
    });
  };
  // once: un segundo Ctrl+C ya no pasa por aquí y termina el proceso de inmediato.
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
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
    const app = createApp({
      postsRepository: createPostsRepository(pool),
      checkDatabase: async () => {
        await pool.query('SELECT 1');
      },
    });
    const server = await listen(app, port);
    closeOnSignals(server, pool);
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
