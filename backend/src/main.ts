// Arranca la API con NestJS: carga backend/.env, crea la app, escucha el puerto y se apaga en orden.
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { fileURLToPath } from 'node:url';
import { AppModule, configureApp } from './app.module.ts';
import { loadEnvFiles, readPort } from './config.ts';
import { describeError } from './errors.ts';

// Si el apagado ordenado no termina en este tiempo, se fuerza la salida.
const SHUTDOWN_TIMEOUT_MS = 10_000;

/** Crea la app y escucha el puerto. Toca: PostgreSQL (al crear el pool) y el puerto. */
async function start(): Promise<void> {
  // backend/.env, tanto desde src/main.ts como desde dist/main.js. No pisa variables ya definidas.
  loadEnvFiles([fileURLToPath(new URL('../.env', import.meta.url))]);
  const port = readPort();

  // abortOnError: false hace que un error al arrancar se lance aquí, en vez de que Nest corte el proceso.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    abortOnError: false,
    logger: ['error', 'warn'],
  });
  configureApp(app);
  // Ante Ctrl+C (SIGINT) o docker stop (SIGTERM), Nest cierra el servidor y llama a los hooks de apagado.
  app.enableShutdownHooks();
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      // unref: este temporizador no mantiene vivo el proceso si todo cierra antes.
      setTimeout(() => {
        console.error('El cierre tardó demasiado: se fuerza la salida.');
        process.exit(1);
      }, SHUTDOWN_TIMEOUT_MS).unref();
    });
  }

  await app.listen(port);
  console.log(`API escuchando en http://localhost:${port}`);
}

try {
  await start();
} catch (error) {
  console.error(`No se pudo iniciar la API: ${describeError(error)}`);
  process.exitCode = 1;
}
