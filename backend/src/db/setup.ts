// Prepara una base: rol de la app, base de datos, tabla y datos de prueba. Lo usan db:setup y los tests.
import { readFile } from 'node:fs/promises';
import pg from 'pg';
import type { AdminConfig, DbConfig } from '../config.ts';

const { Client } = pg;

/** Crea el rol de la app (o le pone la contraseña) y crea la base si no existe. Toca: PostgreSQL como administrador. */
export async function ensureRoleAndDatabase(
  db: DbConfig,
  admin: AdminConfig,
): Promise<void> {
  const client = new Client({
    host: db.host,
    port: db.port,
    user: admin.user,
    password: admin.password,
    database: 'postgres',
  });
  await client.connect();

  try {
    /* CREATE ROLE y CREATE DATABASE no aceptan $1: por eso se escapa. */
    const role = client.escapeIdentifier(db.user);
    const password = client.escapeLiteral(db.password);
    const roleResult = await client.query(
      'SELECT 1 FROM pg_roles WHERE rolname = $1',
      [db.user],
    );
    const roleAction = roleResult.rowCount === 0 ? 'CREATE' : 'ALTER';
    await client.query(
      `${roleAction} ROLE ${role} WITH LOGIN PASSWORD ${password}`,
    );
    const dbResult = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [db.database],
    );

    if (dbResult.rowCount === 0) {
      /* template0: fuerza UTF8 aunque el servidor use otro locale (Windows). */
      await client.query(
        `CREATE DATABASE ${client.escapeIdentifier(db.database)} OWNER ${role} ENCODING 'UTF8' TEMPLATE template0`,
      );
    }
  } finally {
    await client.end();
  }
}

/** Recrea la tabla posts con los datos de prueba (schema.sql y seed.sql). Toca: PostgreSQL como rol de la app. */
export async function resetDatabase(db: DbConfig): Promise<void> {
  const client = new Client(db);
  await client.connect();

  try {
    for (const file of ['schema.sql', 'seed.sql']) {
      const sql = await readFile(
        new URL(`../../db/${file}`, import.meta.url),
        'utf8',
      );
      await client.query(sql);
    }
  } finally {
    await client.end();
  }
}
