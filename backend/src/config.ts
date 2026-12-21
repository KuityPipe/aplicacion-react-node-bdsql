// Configuración leída de variables de entorno. En local vienen de backend/.env y backend/.env.setup.

/** Conexión del rol de la app: es lo único que necesita la API. */
export interface DbConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
}

/** Usuario administrador de PostgreSQL: solo lo usa db:setup para crear el rol y la base. */
export interface AdminConfig {
  user: string;
  password: string;
}

type Env = Record<string, string | undefined>;

/** Carga los archivos de variables que existan. No pisa las variables que ya están definidas. */
export function loadEnvFiles(paths: string[]): void {
  for (const path of paths) {
    try {
      process.loadEnvFile(path);
    } catch (error) {
      // Que el archivo no exista es válido: en Docker y en CI las variables llegan de afuera.
      if (!isMissingFile(error)) {
        throw error;
      }
    }
  }
}

/** Datos de conexión de la app. Toca: solo las variables que recibe. */
export function readDbConfig(env: Env = process.env): DbConfig {
  const vars = requireVars(
    env,
    ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'],
    'backend/.env',
  );
  return {
    host: vars.DB_HOST,
    port: Number(vars.DB_PORT),
    database: vars.DB_NAME,
    user: vars.DB_USER,
    password: vars.DB_PASSWORD,
  };
}

/** Datos del administrador. Toca: solo las variables que recibe. */
export function readAdminConfig(env: Env = process.env): AdminConfig {
  const vars = requireVars(
    env,
    ['DB_ADMIN_USER', 'DB_ADMIN_PASSWORD'],
    'backend/.env.setup',
  );
  return { user: vars.DB_ADMIN_USER, password: vars.DB_ADMIN_PASSWORD };
}

/** Puerto de la API: PORT o 3000. */
export function readPort(env: Env = process.env): number {
  return Number(env.PORT ?? 3000);
}

/** Devuelve las variables pedidas o un error que nombra todas las que faltan. */
function requireVars<Name extends string>(
  env: Env,
  names: Name[],
  localFile: string,
): Record<Name, string> {
  const missing = names.filter((name) => !env[name]);
  if (missing.length > 0) {
    throw new Error(
      `Faltan variables: ${missing.join(', ')}. En local van en ${localFile}.`,
    );
  }
  // Ya se comprobó que ninguna falta, así que el ?? '' nunca se usa.
  return Object.fromEntries(
    names.map((name) => [name, env[name] ?? '']),
  ) as Record<Name, string>;
}

function isMissingFile(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'ENOENT'
  );
}
