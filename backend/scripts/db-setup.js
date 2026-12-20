/** Prepara la base local: rol, base, tabla y datos de prueba. Uso: npm run db:setup. */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Client } = pg;

const ENV_FILE = fileURLToPath(new URL('../.env', import.meta.url));
const SQL_FILES = ['schema.sql', 'seed.sql'];
const REQUIRED_VARS =
[
    'DB_HOST',
    'DB_PORT',
    'DB_NAME',
    'DB_USER',
    'DB_PASSWORD',
    'DB_ADMIN_USER',
    'DB_ADMIN_PASSWORD',
];

/** Lee backend/.env y valida las variables. Toca: process.env. */
function loadConfig()
{
    try
    {
        process.loadEnvFile(ENV_FILE);
    }
    catch (error)
    {
        if (error.code === 'ENOENT')
        {
            throw new Error('No existe backend/.env. Cópialo desde backend/.env.example y completa las contraseñas.', { cause: error });
        }
        throw error;
    }

    const missing = REQUIRED_VARS.filter((name) => !process.env[name]);
    if (missing.length > 0)
    {
        throw new Error('Faltan variables en backend/.env: ' + missing.join(', '));
    }
    return {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        adminUser: process.env.DB_ADMIN_USER,
        adminPassword: process.env.DB_ADMIN_PASSWORD,
    };
}

/** Crea el rol y la base si no existen. Toca: PostgreSQL como superusuario. */
async function ensureRoleAndDatabase(config)
{
    const admin = new Client({
        host: config.host,
        port: config.port,
        user: config.adminUser,
        password: config.adminPassword,
        database: 'postgres',
    });
    await admin.connect();

    try
    {
        /* CREATE ROLE y CREATE DATABASE no aceptan $1: por eso se escapa. */
        const role = admin.escapeIdentifier(config.user);
        const password = admin.escapeLiteral(config.password);
        const roleResult = await admin.query(`SELECT 1 FROM pg_roles WHERE rolname = $1`, [config.user]);
        const roleAction = roleResult.rowCount === 0 ? 'CREATE' : 'ALTER';
        await admin.query(`${roleAction} ROLE ${role} WITH LOGIN PASSWORD ${password}`);
        const dbResult = await admin.query(`SELECT 1 FROM pg_database WHERE datname = $1`, [config.database]);

        if (dbResult.rowCount === 0)
        {
            /* template0: fuerza UTF8 aunque el servidor use otro locale (Windows). */
            await admin.query(`CREATE DATABASE ${admin.escapeIdentifier(config.database)} OWNER ${role} ENCODING 'UTF8' TEMPLATE template0`);
        }
    }
    finally
    {
        await admin.end();
    }
}

/** Ejecuta los .sql de backend/db/ en orden. Toca: archivos SQL y PostgreSQL como rol de la app. */
async function runSqlFiles(config, files)
{
    const client = new Client({
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password,
        database: config.database,
    });
    await client.connect();

    try
    {
        for (const file of files)
        {
            const sql = await readFile(new URL(`../db/${file}`, import.meta.url), 'utf8');
            await client.query(sql);
            console.log(`Script ${file} ejecutado.`);
        }
    }
    finally
    {
        await client.end();
    }
}

/** Traduce errores comunes a una pista. Toca: solo el error que recibe. */
function hintFor(error)
{
    const codes = [error.code, ...(error.errors ?? []).map((inner) => inner.code)];
    if (codes.includes('ECONNREFUSED'))
    {
        return 'PostgreSQL no está corriendo, o DB_HOST y DB_PORT no coinciden con el servidor.';
    }
    if (codes.includes('28P01'))
    {
        return 'La contraseña no coincide: revisa DB_ADMIN_PASSWORD y DB_PASSWORD en backend/.env.';
    }
    return '';
}

/** Ejecuta todo el proceso. Toca: loadConfig, ensureRoleAndDatabase y runSqlFiles. */
async function setupDatabase()
{
    const config = loadConfig();
    await ensureRoleAndDatabase(config);
    console.log(`Rol ${config.user} y base de datos ${config.database} listos.`);
    await runSqlFiles(config, SQL_FILES);
    console.log('Base lista para usar.');
}

try
{
    await setupDatabase();
}
catch (error)
{
    /* AggregateError puede llegar sin mensaje. */
    console.error(`No se pudo preparar la base: ${error.message || error.code || error.name}`);
    const hint = hintFor(error);
    if (hint)
    {
        console.error(`  Pista: ${hint}`);
    }
    process.exitCode = 1;
}
