# Aplicación en React, Node.js, BdSQL

Challenge técnico de práctica: una aplicación para crear, listar, filtrar y eliminar posts (nombre y descripción), con React y Redux en el frontend, una API JSON en Node.js y PostgreSQL como base de datos.

> **Estado:** Fase 3 lista: la aplicación está completa. Se pueden listar, crear, eliminar y filtrar posts por nombre.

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

Para usar la aplicación, levanta la API y la interfaz, cada una en su terminal:

```bash
npm run dev -w backend    # Terminal 1: API en http://localhost:3000
npm run dev -w frontend   # Terminal 2: interfaz en http://localhost:5173
```

Abre `http://localhost:5173`. En desarrollo, Vite reenvía las rutas `/api` a la API, así que no hace falta configurar CORS.

## Uso

- **Listar:** la lista completa se pide una sola vez cada vez que se carga la página.
- **Crear:** nombre y descripción son obligatorios, con un máximo de 100 y 500 caracteres. Se permiten nombres repetidos.
- **Eliminar:** no pide confirmación. Si el post ya no existía, se quita de la lista y se muestra un aviso.
- **Filtrar:** busca por nombre al presionar "Buscar" o Enter. No distingue mayúsculas ni considera los espacios de los bordes, pero las tildes sí cuentan. Con el filtro vacío se ven todos.

## API

| Método   | Ruta             | Respuesta                                                |
| -------- | ---------------- | -------------------------------------------------------- |
| `GET`    | `/api/posts`     | `200` con todos los posts, del más antiguo al más nuevo. |
| `POST`   | `/api/posts`     | `201` con el post creado.                                |
| `DELETE` | `/api/posts/:id` | `200` con el post borrado.                               |

Cuerpo del `POST`: `{ "nombre": "Mi post", "descripcion": "Hola" }`. Los dos campos son obligatorios, se guardan sin espacios en los bordes y admiten hasta 100 y 500 caracteres.

Los errores siempre tienen la forma `{ "error": { "code": "...", "message": "..." } }`:

| Código             | Estado        | Cuándo                                                   |
| ------------------ | ------------- | -------------------------------------------------------- |
| `VALIDATION_ERROR` | `400` o `413` | Datos o id inválidos, o cuerpo mal formado o muy grande. |
| `NOT_FOUND`        | `404`         | El post o la ruta no existen.                            |
| `INTERNAL_ERROR`   | `500`         | Falla del servidor o de la base de datos.                |

## Scripts

| Comando                     | Qué hace                                            |
| --------------------------- | --------------------------------------------------- |
| `npm run db:setup`          | Prepara la base de datos local.                     |
| `npm run dev -w backend`    | Levanta la API y la reinicia al guardar cambios.    |
| `npm run dev -w frontend`   | Levanta la interfaz en `http://localhost:5173`.     |
| `npm run build -w frontend` | Genera la versión de producción en `frontend/dist`. |
| `npm run lint`              | Revisa el código con ESLint.                        |
| `npm run format`            | Formatea el código con Prettier.                    |
| `npm run format:check`      | Comprueba el formato sin cambiar nada.              |

## Problemas frecuentes

| Mensaje                                          | Solución                                                                           |
| ------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `EBADENGINE`                                     | Usa Node 26 (con nvm: `nvm use`).                                                  |
| `No existe backend/.env`                         | Copia `backend/.env.example` a `backend/.env`.                                     |
| `La contraseña no coincide`                      | Revisa las contraseñas en `backend/.env`.                                          |
| `PostgreSQL no está corriendo`                   | Inicia el servicio de PostgreSQL.                                                  |
| `EADDRINUSE`                                     | El puerto 3000 está ocupado: cierra la otra API o cambia `PORT` en `backend/.env`. |
| `No se pudo conectar con la API.` (en la página) | La API no está corriendo: levántala con `npm run dev -w backend`.                  |
| `npm.ps1` no se puede cargar (Windows)           | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`                              |
