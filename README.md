# Aplicación en React, Node.js, BdSQL

Challenge técnico de práctica: una aplicación para crear, listar, filtrar y eliminar posts (nombre y descripción), con React y Redux en el frontend, una API JSON en Node.js y PostgreSQL como base de datos.

> **Estado:** versión base completa en la rama `main`. Las mejoras (Docker, TypeScript, tests automatizados y CI) irán en una rama aparte.

## Cómo funciona

```mermaid
flowchart LR
  N["Navegador<br>React + Redux"] -->|"pide /api/posts"| V["Vite :5173<br>sirve la interfaz"]
  V -->|"reenvía /api"| A["API Express :3000<br>valida y responde JSON"]
  A -->|"SQL con parámetros"| D[("PostgreSQL<br>posts_db")]
```

Para ejecutarla, en este orden:

1. `npm run db:setup` deja la base lista con los datos de prueba.
2. `npm run dev -w backend` levanta la API.
3. `npm run dev -w frontend` levanta la interfaz, que se abre en `http://localhost:5173`.

Al cargar la página, la lista se pide una sola vez. Crear y eliminar envían un `POST` o un `DELETE`, y la pantalla se actualiza con la respuesta, sin volver a pedir la lista. El filtro trabaja sobre la lista que ya está en el navegador.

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

### Windows (PowerShell)

1. Instala Node.js 26, o descarga el instalador de [nodejs.org](https://nodejs.org):

   ```powershell
   winget install --id OpenJS.NodeJS.LTS -e
   ```

2. Cierra PowerShell, ábrelo de nuevo y comprueba las versiones:

   ```powershell
   node -v
   npm -v
   ```

   Deben salir `v26.x` y `11.x`. Si `npm` responde que la ejecución de scripts está deshabilitada, permite los scripts locales (se hace una sola vez) y vuelve a probar:

   ```powershell
   Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
   ```

3. Instala PostgreSQL 18 con el instalador de [postgresql.org/download/windows](https://www.postgresql.org/download/windows/). Deja el puerto 5432 y anota la contraseña que le pongas al usuario `postgres`. Después comprueba que el servicio esté corriendo:

   ```powershell
   Get-Service postgresql*
   ```

   Debe decir `Running`.

## Puesta en marcha

Abre una terminal en la carpeta del proyecto, la que contiene `package.json`. Si descomprimiste el zip, suele quedar una carpeta dentro de otra: entra a la de adentro.

**Ubuntu:**

```bash
nvm use                                # Usa la versión de .nvmrc
npm ci                                 # Instala las versiones exactas del lockfile
cp backend/.env.example backend/.env
```

**Windows (PowerShell):** en el Explorador, haz clic derecho dentro de la carpeta y elige "Abrir en Terminal".

```powershell
npm ci                                            # Instala las versiones exactas del lockfile
Copy-Item backend\.env.example backend\.env
notepad backend\.env
```

Completa `DB_ADMIN_PASSWORD` en `backend/.env` con la contraseña del usuario `postgres` y guarda. Ese archivo no se sube al repo. Después, en cualquiera de los dos sistemas:

```bash
npm run db:setup
```

Crea el rol `posts_app`, la base `posts_db`, la tabla `posts` y 5 posts de prueba. Puedes correrlo las veces que quieras: siempre deja la base en el mismo estado.

Para usar la aplicación, levanta la API y la interfaz, cada una en su propia terminal abierta en la carpeta del proyecto:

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

| Mensaje                                             | Solución                                                                           |
| --------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `npm` o `node` no se reconoce (Windows)             | Cierra y vuelve a abrir PowerShell después de instalar Node.                       |
| `Could not read package.json`                       | Estás en otra carpeta: entra a la que contiene `package.json`.                     |
| `EBADENGINE`                                        | Usa Node 26 (con nvm: `nvm use`).                                                  |
| `No existe backend/.env`                            | Copia `backend/.env.example` a `backend/.env`.                                     |
| `La contraseña no coincide`                         | Revisa las contraseñas en `backend/.env`.                                          |
| `PostgreSQL no está corriendo`                      | Inicia el servicio de PostgreSQL.                                                  |
| `EADDRINUSE`                                        | El puerto 3000 está ocupado: cierra la otra API o cambia `PORT` en `backend/.env`. |
| `No se pudo conectar con la API.` (en la página)    | La API no está corriendo: levántala con `npm run dev -w backend`.                  |
| Windows pregunta por el firewall al levantar la API | Puedes cancelar: la app usa `localhost`, que funciona igual.                       |
| `npm.ps1` no se puede cargar (Windows)              | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`                              |
