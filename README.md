# Aplicación en React, Node.js, BdSQL

Challenge técnico de práctica: una aplicación para crear, listar, filtrar y eliminar posts (nombre y descripción), con React y Redux en el frontend, una API JSON en Node.js y PostgreSQL como base de datos.

> **Estado:** Fase 1 lista: estructura del proyecto, base de datos y herramientas de calidad. La API y la interfaz llegan en las próximas fases.

## Requisitos

| Herramienta | Versión             |
| ----------- | ------------------- |
| Node.js     | 26                  |
| npm         | 11 (viene con Node) |
| PostgreSQL  | 18                  |

## Instalación de requisitos

### Ubuntu

```bash
# Node.js 26 con nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.8/install.sh | bash
# Cierra y vuelve a abrir la terminal, y luego:
nvm install 26

# PostgreSQL, y una contraseña para el usuario postgres
sudo apt install -y postgresql
sudo -u postgres psql -c '\password postgres'
```

### Windows

- **Node.js 26:** `winget install --id OpenJS.NodeJS.LTS -e`, o el instalador de [nodejs.org](https://nodejs.org).
- **PostgreSQL 18:** el instalador de [postgresql.org/download/windows](https://www.postgresql.org/download/windows/). Deja el puerto 5432 y anota la contraseña que le pongas al usuario `postgres`.

## Puesta en marcha

Desde la carpeta del proyecto:

```bash
nvm use                                # Solo con nvm: usa la versión de .nvmrc
npm ci                                 # Instala las versiones exactas del lockfile
cp backend/.env.example backend/.env   # También funciona en PowerShell
```

Completa `DB_ADMIN_PASSWORD` en `backend/.env` con la contraseña del usuario `postgres`. Ese archivo no se sube al repo. Después:

```bash
npm run db:setup
```

Crea el rol `posts_app`, la base `posts_db`, la tabla `posts` y 5 posts de prueba. Puedes correrlo las veces que quieras: siempre deja la base en el mismo estado.

## Scripts

| Comando                | Qué hace                               |
| ---------------------- | -------------------------------------- |
| `npm run db:setup`     | Prepara la base de datos local.        |
| `npm run lint`         | Revisa el código con ESLint.           |
| `npm run format`       | Formatea el código con Prettier.       |
| `npm run format:check` | Comprueba el formato sin cambiar nada. |

## Problemas frecuentes

| Mensaje                                | Solución                                              |
| -------------------------------------- | ----------------------------------------------------- |
| `EBADENGINE`                           | Usa Node 26 (con nvm: `nvm use`).                     |
| `No existe backend/.env`               | Copia `backend/.env.example` a `backend/.env`.        |
| `La contraseña no coincide`            | Revisa las contraseñas en `backend/.env`.             |
| `PostgreSQL no está corriendo`         | Inicia el servicio de PostgreSQL.                     |
| `npm.ps1` no se puede cargar (Windows) | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
