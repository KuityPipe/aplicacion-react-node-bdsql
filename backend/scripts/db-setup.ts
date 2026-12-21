/** Prepara la base local: rol, base, tabla y datos de prueba. Uso: npm run db:setup. */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { codeOf, describeError } from '../src/errors.ts';

const { Client } = pg;

const ENV_FILE = fileURLToPath(new URL('../.env', import.meta.url));
const SQL_FILES = ['schema.sql', 'seed.sql'];
const REQUIRED_VARS = [
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
  'DB_ADMIN_USER',
  'DB_ADMIN_PASSWORD',
] as const;

type RequiredVar = (typeof REQUIRED_VARS)[number];

interface SetupConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  adminUser: string;
  adminPassword: string;
}

/** Lee backend/.env y valida las variables. Toca: process.env. */
function loadConfig(): SetupConfig {
  try {
    process.loadEnvFile(ENV_FILE);
  } catch (error) {
    if (codeOf(error) === 'ENOENT') {
      throw new Error(
        'No existe backend/.env. Cópialo desde backend/.env.example y completa las contraseñas.',
        { cause: error },
      );
    }
    throw error;
  }

  const missing = REQUIRED_VARS.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    throw new Error('Faltan variables en backend/.env: ' + missing.join(', '));
  }
  // Ya se comprobó que ninguna falta: env() solo le avisa a TypeScript.
  const env = (name: RequiredVar) => process.env[name] ?? '';
  return {
    host: env('DB_HOST'),
    port: Number(env('DB_PORT')),
    database: env('DB_NAME'),
    user: env('DB_USER'),
    password: env('DB_PASSWORD'),
    adminUser: env('DB_ADMIN_USER'),
    adminPassword: env('DB_ADMIN_PASSWORD'),
  };
}

/** Crea el rol y la base si no existen. Toca: PostgreSQL como superusuario. */
async function ensureRoleAndDatabase(config: SetupConfig): Promise<void> {
  const admin = new Client({
    host: config.host,
    port: config.port,
    user: config.adminUser,
    password: config.adminPassword,
    database: 'postgres',
  });
  await admin.connect();

  try {
    /* CREATE ROLE y CREATE DATABASE no aceptan $1: por eso se escapa. */
    const role = admin.escapeIdentifier(config.user);
    const password = admin.escapeLiteral(config.password);
    const roleResult = await admin.query(
      `SELECT 1 FROM pg_roles WHERE rolname = $1`,
      [config.user],
    );
    const roleAction = roleResult.rowCount === 0 ? 'CREATE' : 'ALTER';
    await admin.query(
      `${roleAction} ROLE ${role} WITH LOGIN PASSWORD ${password}`,
    );
    const dbResult = await admin.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [config.database],
    );

    if (dbResult.rowCount === 0) {
      /* template0: fuerza UTF8 aunque el servidor use otro locale (Windows). */
      await admin.query(
        `CREATE DATABASE ${admin.escapeIdentifier(config.database)} OWNER ${role} ENCODING 'UTF8' TEMPLATE template0`,
      );
    }
  } finally {
    await admin.end();
  }
}

/** Ejecuta los .sql de backend/db/ en orden. Toca: archivos SQL y PostgreSQL como rol de la app. */
async function runSqlFiles(
  config: SetupConfig,
  files: string[],
): Promise<void> {
  const client = new Client({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
  });
  await client.connect();

  try {
    for (const file of files) {
      const sql = await readFile(
        new URL(`../db/${file}`, import.meta.url),
        'utf8',
      );
      await client.query(sql);
      console.log(`Script ${file} ejecutado.`);
    }
  } finally {
    await client.end();
  }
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
    return 'La contraseña no coincide: revisa DB_ADMIN_PASSWORD y DB_PASSWORD en backend/.env.';
  }
  return '';
}

/** Ejecuta todo el proceso. Toca: loadConfig, ensureRoleAndDatabase y runSqlFiles. */
async function setupDatabase(): Promise<void> {
  const config = loadConfig();
  await ensureRoleAndDatabase(config);
  console.log(`Rol ${config.user} y base de datos ${config.database} listos.`);
  await runSqlFiles(config, SQL_FILES);
  console.log('Base lista para usar.');
}

try {
  await setupDatabase();
} catch (error) {
  console.error(`No se pudo preparar la base: ${describeError(error)}`);
  const hint = hintFor(error);
  if (hint) {
    console.error(`  Pista: ${hint}`);
  }
  process.exitCode = 1;
}
