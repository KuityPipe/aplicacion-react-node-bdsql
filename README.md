# Aplicación en React, Node.js, BdSQL

Challenge técnico de práctica: una aplicación para crear, listar, filtrar y eliminar posts (nombre y descripción), con React y Redux en el frontend, una API JSON en Node.js y PostgreSQL como base de datos.

> **Rama `mejora`:** la misma aplicación de `main`, con TypeScript, la API migrada de Express a NestJS 12, reglas de integridad en la base, 155 tests automatizados en cinco niveles, cobertura medida, Docker Compose y CI en GitHub Actions. La versión base, tal como pide el enunciado, está en la rama `main`.

## Qué agrega esta rama

| Mejora     | Detalle                                                                                                                                            |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript | Backend y frontend. La API de NestJS se compila con `tsc`; `db:setup` y los tests corren el TypeScript directo.                                    |
| NestJS     | La API pasó de Express a NestJS 12 con el mismo contrato: los tests de pytest y Playwright no cambiaron.                                           |
| Integridad | Ni el nombre ni la descripción se repiten entre los posts activos. Cada post guarda su fecha de creación, y el borrado es lógico.                  |
| Diseño     | Paleta de correo aéreo con modo oscuro, contraste WCAG AA y tipografía Atkinson Hyperlegible Next.                                                 |
| Tests      | Unitarios, de integración, de componentes, end-to-end (Playwright) y de contrato de la API (pytest).                                               |
| Docker     | `docker compose up --build` levanta base, API e interfaz.                                                                                          |
| CI         | GitHub Actions corre formato, lint, tipos, todos los tests con cobertura, el build y Docker en cada push, y puede mandar el análisis a SonarCloud. |
| Seguridad  | La clave del administrador de PostgreSQL ya no está en el entorno de la API (`backend/.env.setup`).                                                |
| Robustez   | `GET /api/health`, apagado ordenado ante `Ctrl+C` o `docker stop`, y un `CHECK` de la base más estricto.                                           |

## Cómo funciona

```mermaid
flowchart LR
  N["Navegador<br>React + Redux"] -->|"pide /api/posts"| V["Vite :5173 en desarrollo<br>nginx :8080 en Docker"]
  V -->|"reenvía /api"| A["API NestJS :3000<br>valida y responde JSON"]
  A -->|"SQL con parámetros"| D[("PostgreSQL<br>posts_db")]
```

Al cargar la página, la lista se pide una sola vez. Crear y eliminar envían un `POST` o un `DELETE`, y la pantalla se actualiza con la respuesta, sin volver a pedir la lista. El filtro trabaja sobre la lista que ya está en el navegador.

## Requisitos

| Herramienta | Versión             | Para qué                          |
| ----------- | ------------------- | --------------------------------- |
| Node.js     | 26                  | La app y sus tests                |
| npm         | 11 (viene con Node) | Dependencias y scripts            |
| PostgreSQL  | 18                  | La base de datos                  |
| Python      | 3.13                | Solo para los tests con pytest    |
| Docker      | Engine o Desktop    | Solo para levantar todo en Docker |

Sigue solo la sección de tu sistema: [Linux (Ubuntu)](#linux-ubuntu) o [Windows (PowerShell)](#windows-powershell). Para Docker, ve a [Docker](#docker).

## Linux (Ubuntu)

Todos los comandos van en la terminal.

### 1. Instalar Node.js, PostgreSQL y Python

Instala nvm, el administrador de versiones de Node:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.8/install.sh | bash
```

Cierra la terminal, ábrela de nuevo y sigue:

```bash
nvm install 26
node -v                                         # Debe decir v26.x
npm -v                                          # Debe decir 11.x
sudo apt install -y postgresql python3-venv
sudo -u postgres psql -c '\password postgres'   # Elige la contraseña del usuario postgres
pg_lsclusters                                   # La columna Status debe decir online
```

### 2. Preparar el proyecto

Entra a la carpeta del proyecto, la que contiene `package.json`, y corre:

```bash
nvm use                                            # Usa la versión de .nvmrc
npm ci                                             # Instala las versiones exactas del lockfile
cp backend/.env.example backend/.env               # Conexión de la API
cp backend/.env.setup.example backend/.env.setup   # Administrador, solo para db:setup
```

Abre `backend/.env.setup`, completa `DB_ADMIN_PASSWORD` con la contraseña del usuario `postgres` y guarda. En nano se guarda con `Ctrl+O` y Enter, y se sale con `Ctrl+X`. Ninguno de los dos archivos se sube al repo.

```bash
nano backend/.env.setup
```

Después crea la base. Puedes repetirlo cuando quieras volver a los 5 posts de prueba:

```bash
npm run db:setup
```

### 3. Ejecutar

Abre dos terminales en la carpeta del proyecto.

Terminal 1, la API en `http://localhost:3000`:

```bash
npm run dev -w backend
```

Terminal 2, la interfaz en `http://localhost:5173`:

```bash
npm run dev -w frontend
```

Abre `http://localhost:5173` en el navegador.

### 4. Correr los tests

Unitarios, de integración y de componentes (necesitan PostgreSQL corriendo):

```bash
npm test
```

End-to-end con Playwright. La primera vez instala Chromium, y te pide la clave de sudo para las librerías del sistema:

```bash
npx playwright install --with-deps chromium
npm run test:e2e
```

Contrato de la API con pytest. Necesitan la API corriendo (`npm run dev -w backend` en otra terminal):

```bash
python3 -m venv .venv                         # Solo la primera vez
source .venv/bin/activate                     # En cada terminal nueva
pip install -r tests-python/requirements.txt  # Solo la primera vez
pytest tests-python
```

## Windows (PowerShell)

Todos los comandos van en PowerShell.

### 1. Instalar Node.js, PostgreSQL y Python

1. Instala Node.js 26 y Python 3.13, o descarga los instaladores de [nodejs.org](https://nodejs.org) y [python.org](https://www.python.org/downloads/windows/):

   ```powershell
   winget install --id OpenJS.NodeJS.LTS -e
   winget install --id Python.Python.3.13 -e
   ```

2. Cierra PowerShell, ábrelo de nuevo y comprueba las versiones:

   ```powershell
   node -v
   npm -v
   py --version
   ```

   Deben salir `v26.x`, `11.x` y `Python 3.13.x`. Si `npm` responde que la ejecución de scripts está deshabilitada, permite los scripts locales (se hace una sola vez) y vuelve a probar:

   ```powershell
   Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
   ```

3. Instala PostgreSQL 18 con el instalador de [postgresql.org/download/windows](https://www.postgresql.org/download/windows/). Deja el puerto 5432 y anota la contraseña que le pongas al usuario `postgres`. Después comprueba que el servicio esté corriendo:

   ```powershell
   Get-Service postgresql*
   ```

   Debe decir `Running`.

### 2. Preparar el proyecto

En el Explorador, entra a la carpeta del proyecto, la que contiene `package.json`. Si descargaste el zip, suele quedar una carpeta dentro de otra: entra a la de adentro. Haz clic derecho dentro de la carpeta, elige "Abrir en Terminal" y corre:

```powershell
npm ci                                                      # Instala las versiones exactas del lockfile
Copy-Item backend\.env.example backend\.env                 # Conexión de la API
Copy-Item backend\.env.setup.example backend\.env.setup     # Administrador, solo para db:setup
```

Abre `backend\.env.setup`, completa `DB_ADMIN_PASSWORD` con la contraseña del usuario `postgres`, guarda y cierra el Bloc de notas. Ninguno de los dos archivos se sube al repo.

```powershell
notepad backend\.env.setup
```

Después crea la base. Puedes repetirlo cuando quieras volver a los 5 posts de prueba:

```powershell
npm run db:setup
```

### 3. Ejecutar

Abre dos terminales en la carpeta del proyecto, con el mismo clic derecho.

Terminal 1, la API en `http://localhost:3000`:

```powershell
npm run dev -w backend
```

Terminal 2, la interfaz en `http://localhost:5173`:

```powershell
npm run dev -w frontend
```

Abre `http://localhost:5173` en el navegador.

### 4. Correr los tests

Unitarios, de integración y de componentes (necesitan PostgreSQL corriendo):

```powershell
npm test
```

End-to-end con Playwright. La primera vez instala Chromium:

```powershell
npx playwright install chromium
npm run test:e2e
```

Contrato de la API con pytest. Necesitan la API corriendo (`npm run dev -w backend` en otra terminal):

```powershell
py -m venv .venv                              # Solo la primera vez
.venv\Scripts\Activate.ps1                    # En cada terminal nueva
pip install -r tests-python\requirements.txt  # Solo la primera vez
pytest tests-python
```

## Docker

Levanta la base, la API y la interfaz sin instalar Node ni PostgreSQL. Cada `docker compose up` vuelve a los 5 posts de prueba. La clave de `postgres` del contenedor va en un `.env` en la raíz, que no se sube al repo.

### En Linux

Instala Docker Engine siguiendo [docs.docker.com/engine/install/ubuntu](https://docs.docker.com/engine/install/ubuntu/). En la carpeta del proyecto:

```bash
cp .env.example .env
nano .env                        # Inventa una clave para POSTGRES_PASSWORD
docker compose up --build        # La interfaz queda en http://localhost:8080
```

Para apagar todo y borrar la base del contenedor, en otra terminal:

```bash
docker compose down --volumes
```

### En Windows

Instala Docker Desktop siguiendo [docs.docker.com/desktop/setup/install/windows-install](https://docs.docker.com/desktop/setup/install/windows-install/) y ábrelo. En la carpeta del proyecto:

```powershell
Copy-Item .env.example .env
notepad .env                     # Inventa una clave para POSTGRES_PASSWORD
docker compose up --build        # La interfaz queda en http://localhost:8080
```

Para apagar todo y borrar la base del contenedor, en otra terminal:

```powershell
docker compose down --volumes
```

## Uso

- **Listar:** la lista completa se pide una sola vez cada vez que se carga la página.
- **Crear:** nombre y descripción son obligatorios, con un máximo de 100 y 500 caracteres. Ninguno de los dos puede repetirse en otro post, sin distinguir mayúsculas ni espacios en los bordes: si se repite, la pantalla muestra el aviso de la API.
- **Eliminar:** no pide confirmación. El borrado es lógico: el post deja de verse, pero queda en la base con su fecha de borrado. Si el post ya no existía, se quita de la lista y se muestra un aviso.
- **Filtrar:** busca por nombre al presionar "Buscar" o Enter. No distingue mayúsculas ni considera los espacios de los bordes, pero las tildes sí cuentan. Con el filtro vacío se ven todos.

## API

| Método   | Ruta             | Respuesta                                                                 |
| -------- | ---------------- | ------------------------------------------------------------------------- |
| `GET`    | `/api/posts`     | `200` con los posts activos, del más antiguo al más nuevo.                |
| `POST`   | `/api/posts`     | `201` con el post creado; `409` si el nombre o la descripción ya existen. |
| `DELETE` | `/api/posts/:id` | `200` con el post borrado y su `deletedAt`.                               |
| `GET`    | `/api/health`    | `200` si la API y la base responden; `503` si la base no.                 |

Cuerpo del `POST`: `{ "nombre": "Mi post", "descripcion": "Hola" }`. Los dos campos son obligatorios, se guardan sin espacios en los bordes y admiten hasta 100 y 500 caracteres.

Cada post trae `id`, `nombre`, `descripcion` y `createdAt`, la fecha de creación en ISO 8601 y UTC (por ejemplo, `2026-11-03T12:10:00.000Z`).

Los errores siempre tienen la forma `{ "error": { "code": "...", "message": "..." } }`:

| Código                | Estado        | Cuándo                                                   |
| --------------------- | ------------- | -------------------------------------------------------- |
| `VALIDATION_ERROR`    | `400` o `413` | Datos o id inválidos, o cuerpo mal formado o muy grande. |
| `NOT_FOUND`           | `404`         | El post o la ruta no existen.                            |
| `CONFLICT`            | `409`         | El nombre o la descripción ya existen en otro post.      |
| `SERVICE_UNAVAILABLE` | `503`         | La base de datos no responde (solo `/api/health`).       |
| `INTERNAL_ERROR`      | `500`         | Falla del servidor o de la base de datos.                |

## Tests

| Nivel               | Herramienta                         | Tests | Qué prueba                                                                                        | Comando                               |
| ------------------- | ----------------------------------- | ----- | ------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Unitarios (backend) | Vitest, supertest y @nestjs/testing | 74    | Validación, configuración, capa HTTP con un repositorio en memoria, apagado y errores de unicidad | `npm run test:unit -w backend`        |
| Integración         | Vitest, supertest y PostgreSQL      | 20    | La API de Nest contra una base real, `posts_test`                                                 | `npm run test:integration -w backend` |
| Componentes         | Vitest, Testing Library y jsdom     | 25    | La pantalla completa con una API falsa                                                            | `npm run test -w frontend`            |
| End-to-end          | Playwright (Chromium)               | 10    | Interfaz, API y base reales, con la base `posts_e2e`                                              | `npm run test:e2e`                    |
| Contrato de la API  | pytest y requests                   | 26    | La API desde afuera, como cualquier cliente HTTP                                                  | `pytest tests-python`                 |

`npm test` corre los tres primeros niveles. Integración y E2E usan sus propias bases, `posts_test` y `posts_e2e`. pytest corre contra la API de desarrollo y borra los posts que crea; como el borrado es lógico, quedan en `posts_db` marcados como borrados hasta el próximo `npm run db:setup`.

### Cobertura

`npm run test:coverage` corre los tres primeros niveles midiendo qué parte del código ejecutan, y falla si la cobertura baja de los mínimos: 90 % de líneas y sentencias, 95 % de funciones y 80 % de ramas. Hoy está sobre 95 % de líneas en el backend y en el frontend. El detalle queda en `backend/coverage/index.html` y `frontend/coverage/index.html`; ábrelos en el navegador para ver, línea por línea, qué código no prueba ningún test.

### SonarCloud

El CI puede mandar cada análisis a SonarCloud, que revisa bugs, código duplicado, problemas de seguridad y la cobertura. Está listo en `sonar-project.properties` y en el job `tests`, pero se activa solo cuando el repo tiene el secreto `SONAR_TOKEN`; mientras no lo tenga, el CI se salta ese paso. Para activarlo, una sola vez:

1. Entra a [sonarcloud.io](https://sonarcloud.io) con tu cuenta de GitHub e importa el repo `aplicacion-react-node-bdsql`.
2. En el proyecto, ve a Administration → Analysis Method y desactiva Automatic Analysis: el análisis lo hace el CI, que además sube la cobertura.
3. Crea un token en My Account → Security. En GitHub, guárdalo en Settings → Secrets and variables → Actions → New repository secret, con el nombre `SONAR_TOKEN`.
4. Revisa que `sonar.organization` y `sonar.projectKey` de `sonar-project.properties` coincidan con los de la página Information del proyecto en SonarCloud.

## Trazabilidad

Cada requisito del enunciado y los tests que lo verifican:

| Requisito                                                     | Dónde está                                                                        | Tests que lo verifican                                                                                                                                                               |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| App React con Redux para posts (nombre, descripción)          | `frontend/src/features/posts/`                                                    | Componentes: todo `App.test.tsx` y `postsSlice.test.ts`                                                                                                                              |
| Insertar                                                      | `PostForm.tsx`, `POST /api/posts`                                                 | Componentes "crear", unitarios e integración de `POST`, pytest `TestCreatePost`, E2E "crea un post"                                                                                  |
| Eliminar                                                      | `PostList.tsx`, `DELETE /api/posts/:id`                                           | Componentes "eliminar", unitarios e integración de `DELETE`, pytest `TestDeletePost`, E2E "elimina" y "otra pestaña"                                                                 |
| Listar                                                        | `PostList.tsx`, `GET /api/posts`                                                  | Componentes "listar", integración `GET`, pytest `TestListPosts`, E2E "posts de prueba"                                                                                               |
| Filtrar por nombre localmente                                 | `selectVisiblePosts` en `postsSlice.ts`                                           | Componentes "filtrar", `postsSlice.test.ts`, E2E "filtra… sin volver a llamar a la API"                                                                                              |
| Estructura Formulario, Filtro y Lista                         | `PostForm`, `PostFilter`, `PostList`                                              | Componentes y E2E, que los encuentran por su rol y su etiqueta                                                                                                                       |
| API JSON: crear y eliminar devuelven el post, listar todos    | `backend/src/posts/posts.controller.ts`                                           | Unitarios `app.test.ts`, integración y pytest                                                                                                                                        |
| PostgreSQL                                                    | `backend/db/schema.sql`                                                           | Integración, incluidas las restricciones `CHECK` y `varchar` sin pasar por la API                                                                                                    |
| Nombre y descripción únicos (regla de esta rama)              | Índices únicos parciales en `schema.sql`, `conflictFrom` en `posts.repository.ts` | Unitarios `posts.repository.test.ts` y 409 de `app.test.ts`, integración "409", pytest `test_rejects_a_repeated_*`, componentes "nombre ya existe (409)", E2E "nombre que ya existe" |
| Fecha de creación y borrado lógico (regla de esta rama)       | `created_at` y `deleted_at` en `schema.sql`, `posts.repository.ts`                | Integración "fecha de creación" y "lo marca como borrado", pytest del orden por `createdAt` y del `deletedAt`                                                                        |
| Una sola llamada a la lista por carga de la vista             | `condition` de `fetchPosts`                                                       | Componentes "pide la lista una sola vez… StrictMode", E2E "una sola vez por cada carga"                                                                                              |
| Nombres: JSON y JS en camelCase, snake_case donde corresponde | Todo el código                                                                    | ESLint y Prettier; los tests en Python usan snake_case, como Ruby                                                                                                                    |

## Decisiones técnicas

- **TypeScript 6 y no 7.** TypeScript 7 es el compilador reescrito en Go, y typescript-eslint todavía exige una versión menor que 6.1.
- **Build solo para la API.** NestJS necesita compilar sus decoradores, así que `npm run build -w backend` genera `dist/` con `tsc`. `db:setup`, los tests y `npm run dev` siguen sin paso de build: los dos primeros con Node directo y el último con tsx.
- **Clave del administrador aparte.** `backend/.env.setup` solo lo lee `db:setup`; la API trabaja con el rol `posts_app`, de mínimos privilegios. En Docker pasa lo mismo: solo el servicio `setup` recibe la clave.
- **Unicidad en la base, no en la API.** Revisar con un `SELECT` antes del `INSERT` deja pasar dos peticiones simultáneas; el índice único no. La API traduce el error `23505` de PostgreSQL a un `409` con un mensaje claro.
- **Índices parciales y borrado lógico.** Los índices únicos miran solo los posts activos (`WHERE deleted_at IS NULL`): un post borrado queda como historial, y su nombre y su descripción se pueden volver a usar.
- **Fechas en `timestamptz`.** `created_at` y `deleted_at` guardan el instante en UTC. La API los entrega en ISO 8601 y cada cliente los muestra en su zona horaria.
- **Tests contra una base real.** Un repositorio en memoria no detecta ids generados, restricciones ni problemas de codificación. Integración y E2E usan bases propias para no borrar datos de desarrollo.
- **Sin reintentos en Playwright.** Un test que a veces falla se arregla; reintentarlo esconde el problema.
- **E2E sobre el build de producción.** Playwright prueba lo que se entrega (`vite build` y `vite preview`), en puertos propios.
- **`setup` como servicio de una sola vez en Docker.** La API arranca solo si la base quedó lista (`service_completed_successfully`) y nginx solo si la API responde `/api/health`.

## Scripts

Son los mismos en Linux y en Windows.

| Comando                               | Qué hace                                                 |
| ------------------------------------- | -------------------------------------------------------- |
| `npm run db:setup`                    | Prepara la base de datos local.                          |
| `npm run dev -w backend`              | Levanta la API con tsx y la reinicia al guardar cambios. |
| `npm run build -w backend`            | Compila la API a `backend/dist`.                         |
| `npm run start -w backend`            | Corre la API compilada (después de `build`).             |
| `npm run dev -w frontend`             | Levanta la interfaz en `http://localhost:5173`.          |
| `npm run build -w frontend`           | Revisa tipos y genera la versión de producción.          |
| `npm test`                            | Tests unitarios, de integración y de componentes.        |
| `npm run test:coverage`               | Los mismos tests, con cobertura y mínimos.               |
| `npm run test:unit -w backend`        | Solo los unitarios del backend, sin base de datos.       |
| `npm run test:integration -w backend` | Solo los de integración, contra `posts_test`.            |
| `npm run test:e2e`                    | Tests end-to-end con Playwright.                         |
| `npm run typecheck`                   | Revisa los tipos de todos los workspaces.                |
| `npm run lint`                        | Revisa el código con ESLint.                             |
| `npm run format`                      | Formatea el código con Prettier.                         |
| `npm run format:check`                | Comprueba el formato sin cambiar nada.                   |

## Problemas frecuentes

### En los dos sistemas

| Mensaje                                          | Solución                                                                                      |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `Could not read package.json`                    | Estás en otra carpeta: entra a la que contiene `package.json`.                                |
| `EBADENGINE`                                     | La versión de Node no es la 26. Instálala con los pasos de tu sistema.                        |
| `Faltan variables: ... En local van en ...`      | Crea el archivo que indica el mensaje a partir de su `.example`, con los pasos de tu sistema. |
| `La contraseña no coincide`                      | Revisa `DB_ADMIN_PASSWORD` en `backend/.env.setup` y `DB_PASSWORD` en `backend/.env`.         |
| `EADDRINUSE`                                     | El puerto 3000 está ocupado: cierra la otra API o cambia `PORT` en `backend/.env`.            |
| `Cannot find module ... dist/main.js`            | Falta compilar la API: corre `npm run build -w backend` antes de `npm run start -w backend`.  |
| `No se pudo conectar con la API.` (en la página) | La API no está corriendo: levántala con `npm run dev -w backend`.                             |
| `No se pudo preparar la base de pruebas`         | Los tests de integración necesitan PostgreSQL corriendo y `backend/.env.setup` completo.      |
| `Executable doesn't exist` (Playwright)          | Falta Chromium: instálalo con el comando de Playwright de tu sistema.                         |
| `http://localhost:3100 is already used`          | Quedó una corrida E2E abierta, o algo usa los puertos 3100 o 4173: ciérralo.                  |
| `La API no responde en http://localhost:3000`    | pytest necesita la API: levántala con `npm run dev -w backend`.                               |
| `Falta POSTGRES_PASSWORD` (Docker)               | Crea el `.env` de la raíz a partir de `.env.example`.                                         |

### Solo en Linux

| Mensaje                             | Solución                                                     |
| ----------------------------------- | ------------------------------------------------------------ |
| `nvm: command not found`            | Cierra y vuelve a abrir la terminal después de instalar nvm. |
| `PostgreSQL no está corriendo`      | `sudo systemctl start postgresql`                            |
| `ensurepip is not available` (venv) | `sudo apt install -y python3-venv`                           |
| `permission denied ... docker.sock` | `sudo usermod -aG docker $USER` y vuelve a iniciar sesión.   |

### Solo en Windows

| Mensaje                                       | Solución                                                                |
| --------------------------------------------- | ----------------------------------------------------------------------- |
| `npm`, `node` o `py` no se reconoce           | Cierra y vuelve a abrir PowerShell después de instalarlos.              |
| `npm.ps1` o `Activate.ps1` no se puede cargar | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`                   |
| `PostgreSQL no está corriendo`                | Abre PowerShell como administrador y corre `Start-Service postgresql*`. |
| El firewall pregunta al levantar la API       | Puedes cancelar: la app usa `localhost`, que funciona igual.            |
| `docker` no responde                          | Abre Docker Desktop y espera a que diga que está corriendo.             |

## Migración a NestJS

La API pasó de Express a NestJS 12 sin cambiar su contrato. La prueba: los tests de contrato (pytest), los E2E (Playwright) y los tests de capa HTTP son los mismos que con Express y pasan sin cambios en sus casos. La versión con Express queda en el historial: es el commit anterior a `refactor(api): migrar la API de Express a NestJS`.

| Pieza              | Antes, con Express                     | Ahora, con NestJS                                                    |
| ------------------ | -------------------------------------- | -------------------------------------------------------------------- |
| Rutas              | `posts.routes.ts` con un `Router`      | `PostsController` y `HealthController` con decoradores               |
| Validación         | Funciones llamadas en cada ruta        | Pipes (`PostInputPipe`, `PostIdPipe`) con las mismas funciones       |
| Errores            | Middleware de 4 parámetros             | Filtro global `ApiExceptionFilter`, con el mismo formato             |
| Dependencias       | `createApp({ postsRepository, … })`    | Módulos y proveedores de Nest, con tokens e `@Inject`                |
| Pool de PostgreSQL | Creado en `server.ts`                  | `DatabaseModule`, que lo comprueba al arrancar y lo cierra al apagar |
| Apagado ordenado   | `server.close()` y `pool.end()` a mano | `enableShutdownHooks()` y los hooks del módulo de la base            |
| Tests de capa HTTP | `request(createApp(...))`              | `Test.createTestingModule` con `overrideProvider`                    |

Decisiones:

- **Sin `emitDecoratorMetadata`.** Cada dependencia se inyecta con `@Inject(TOKEN)`, así Nest no necesita los tipos del constructor. Eso permite que Vitest y tsx corran el código sin un compilador especial.
- **`/api` en cada controlador y no `setGlobalPrefix`.** Con el prefijo global, una ruta fuera de `/api` respondía el 404 en HTML de Express; así, cualquier ruta inexistente responde el JSON de siempre.
- **`abortOnError: false`.** Si la base no responde al arrancar, el error llega a `main.ts`, que escribe `No se pudo iniciar la API` y sale con código 1, en vez de que Nest corte el proceso.
- **Código de salida al apagar.** Fuera de Docker, Nest vuelve a emitir la señal al terminar, así que el proceso sale con 143 (128 + 15, SIGTERM), lo normal para un proceso detenido por señal. En Docker, como PID 1, sale con 0. En los dos casos los hooks de apagado corren antes.
- **El paso de build en Docker.** La imagen de la API ahora tiene dos etapas: una compila y la otra solo lleva `dist/`, las dependencias de producción y lo que necesita `db:setup`.
