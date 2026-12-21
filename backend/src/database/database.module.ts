// Módulo de la base: crea el pool de PostgreSQL, lo comprueba al arrancar y lo cierra al apagar.
import {
  Global,
  Inject,
  Module,
  type BeforeApplicationShutdown,
  type OnApplicationShutdown,
} from '@nestjs/common';
import pg from 'pg';
import { readDbConfig } from '../config.ts';

// Tokens de inyección: las interfaces no existen en tiempo de ejecución, así que Nest identifica cada dependencia por un símbolo.
export const PG_POOL = Symbol('PG_POOL');
export const CHECK_DATABASE = Symbol('CHECK_DATABASE');

/** Resuelve si la base responde y lanza si no. */
export type CheckDatabase = () => Promise<void>;

/** Crea el pool y falla al arrancar si la base no responde, y no en la primera petición. */
async function createPool(): Promise<pg.Pool> {
  const pool = new pg.Pool(readDbConfig());
  // Sin este listener, si PostgreSQL corta una conexión inactiva, el proceso se cae.
  pool.on('error', (error) => {
    console.error(`Se perdió una conexión con PostgreSQL: ${error.message}`);
  });
  try {
    await pool.query('SELECT 1');
  } catch (error) {
    await pool.end();
    throw error;
  }
  return pool;
}

// @Global: cualquier módulo puede inyectar PG_POOL o CHECK_DATABASE sin importar este módulo.
@Global()
@Module({
  providers: [
    { provide: PG_POOL, useFactory: createPool },
    {
      provide: CHECK_DATABASE,
      useFactory:
        (pool: pg.Pool): CheckDatabase =>
        async () => {
          await pool.query('SELECT 1');
        },
      inject: [PG_POOL],
    },
  ],
  exports: [PG_POOL, CHECK_DATABASE],
})
export class DatabaseModule
  implements BeforeApplicationShutdown, OnApplicationShutdown
{
  private readonly pool: pg.Pool;

  constructor(@Inject(PG_POOL) pool: pg.Pool) {
    this.pool = pool;
  }

  /** Antes de cerrar el servidor. signal llega solo si el cierre vino de Ctrl+C o docker stop. */
  beforeApplicationShutdown(signal?: string): void {
    if (signal) {
      console.log(`${signal} recibido: cerrando la API…`);
    }
  }

  /** Con el servidor ya cerrado: cierra las conexiones a PostgreSQL. */
  async onApplicationShutdown(signal?: string): Promise<void> {
    await this.pool.end();
    if (signal) {
      console.log('API cerrada.');
    }
  }
}
