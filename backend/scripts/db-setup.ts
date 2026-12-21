/** Prepara la base local: rol, base, tabla y datos de prueba. Uso: npm run db:setup. */
import { fileURLToPath } from 'node:url';
import { loadEnvFiles, readAdminConfig, readDbConfig } from '../src/config.ts';
import { ensureRoleAndDatabase, resetDatabase } from '../src/db/setup.ts';
import { codeOf, describeError } from '../src/errors.ts';

/** Ruta absoluta de un archivo de backend/, sin importar desde qué carpeta se corra el script. */
function backendFile(name: string): string {
  return fileURLToPath(new URL(`../${name}`, import.meta.url));
}

/** Traduce errores comunes a una pista. Toca: solo el error que recibe. */
function hintFor(error: unknown): string {
  // AggregateError trae varios errores dentro (uno por cada dirección que probó).
  const inner = error instanceof AggregateError ? error.errors : [];
  const codes = [codeOf(error), ...inner.map((item) => codeOf(item))];
  if (codes.includes('ECONNREFUSED')) {
    return 'PostgreSQL no está corriendo, o DB_HOST y DB_PORT no coinciden con el servidor.';
  }
  if (codes.includes('28P01')) {
    return 'La contraseña no coincide: revisa DB_ADMIN_PASSWORD en backend/.env.setup y DB_PASSWORD en backend/.env.';
  }
  return '';
}

try {
  // .env: conexión de la app. .env.setup: administrador, que la API nunca lee.
  loadEnvFiles([backendFile('.env'), backendFile('.env.setup')]);
  const db = readDbConfig();
  const admin = readAdminConfig();

  await ensureRoleAndDatabase(db, admin);
  console.log(`Rol ${db.user} y base de datos ${db.database} listos.`);
  await resetDatabase(db);
  console.log('Tabla posts recreada con los datos de prueba. Base lista.');
} catch (error) {
  console.error(`No se pudo preparar la base: ${describeError(error)}`);
  const hint = hintFor(error);
  if (hint) {
    console.error(`  Pista: ${hint}`);
  }
  process.exitCode = 1;
}
