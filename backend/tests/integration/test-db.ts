// Base de los tests de integración: posts_test (o TEST_DB_NAME), nunca la de desarrollo.
import { fileURLToPath } from 'node:url';
import {
  loadEnvFiles,
  readAdminConfig,
  readDbConfig,
  type AdminConfig,
  type DbConfig,
} from '../../src/config.ts';

/** Conexión a la base de pruebas y datos del administrador, leídos como en db:setup. */
export function testDatabase(): { db: DbConfig; admin: AdminConfig } {
  loadEnvFiles([backendFile('.env'), backendFile('.env.setup')]);
  const devDb = readDbConfig();
  const database = process.env.TEST_DB_NAME ?? 'posts_test';
  // Cada test borra y recrea la tabla: nunca debe apuntar a la base con tus datos.
  if (database === devDb.database) {
    throw new Error(
      `TEST_DB_NAME no puede ser ${database}, la misma base que DB_NAME: los tests la borran.`,
    );
  }
  return { db: { ...devDb, database }, admin: readAdminConfig() };
}

function backendFile(name: string): string {
  return fileURLToPath(new URL(`../../${name}`, import.meta.url));
}
