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

Sigue solo la sección de tu sistema: [Linux (Ubuntu)](#linux-ubuntu) o [Windows (PowerShell)](#windows-powershell).

## Linux (Ubuntu)

Todos los comandos van en la terminal.

### 1. Instalar Node.js y PostgreSQL

Instala nvm, el administrador de versiones de Node:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.8/install.sh | bash
```

Cierra la terminal, ábrela de nuevo y sigue:

```bash
nvm install 26
node -v                                         # Debe decir v26.x
npm -v                                          # Debe decir 11.x
sudo apt install -y postgresql
sudo -u postgres psql -c '\password postgres'   # Elige la contraseña del usuario postgres
pg_lsclusters                                   # La columna Status debe decir online
```

### 2. Preparar el proyecto

Entra a la carpeta del proyecto, la que contiene `package.json`, y corre:

```bash
nvm use                                # Usa la versión de .nvmrc
npm ci                                 # Instala las versiones exactas del lockfile
cp backend/.env.example backend/.env
```

Abre `backend/.env`, completa `DB_ADMIN_PASSWORD` con la contraseña del usuario `postgres` y guarda. En nano se guarda con `Ctrl+O` y Enter, y se sale con `Ctrl+X`. Ese archivo no se sube al repo.

```bash
nano backend/.env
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

## Windows (PowerShell)

Todos los comandos van en PowerShell.

### 1. Instalar Node.js y PostgreSQL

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

### 2. Preparar el proyecto

En el Explorador, entra a la carpeta del proyecto, la que contiene `package.json`. Si descargaste el zip, suele quedar una carpeta dentro de otra: entra a la de adentro. Haz clic derecho dentro de la carpeta, elige "Abrir en Terminal" y corre:

```powershell
npm ci                                          # Instala las versiones exactas del lockfile
Copy-Item backend\.env.example backend\.env
```

Abre `backend\.env`, completa `DB_ADMIN_PASSWORD` con la contraseña del usuario `postgres`, guarda y cierra el Bloc de notas. Ese archivo no se sube al repo.

```powershell
notepad backend\.env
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

Son los mismos en Linux y en Windows.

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

### En los dos sistemas

| Mensaje                                          | Solución                                                                             |
| ------------------------------------------------ | ------------------------------------------------------------------------------------ |
| `Could not read package.json`                    | Estás en otra carpeta: entra a la que contiene `package.json`.                       |
| `EBADENGINE`                                     | La versión de Node no es la 26. Instálala con los pasos de tu sistema.               |
| `No existe backend/.env`                         | Crea `backend/.env` a partir de `backend/.env.example`, con los pasos de tu sistema. |
| `La contraseña no coincide`                      | Revisa las contraseñas en `backend/.env`.                                            |
| `EADDRINUSE`                                     | El puerto 3000 está ocupado: cierra la otra API o cambia `PORT` en `backend/.env`.   |
| `No se pudo conectar con la API.` (en la página) | La API no está corriendo: levántala con `npm run dev -w backend`.                    |

### Solo en Linux

| Mensaje                        | Solución                                                     |
| ------------------------------ | ------------------------------------------------------------ |
| `nvm: command not found`       | Cierra y vuelve a abrir la terminal después de instalar nvm. |
| `PostgreSQL no está corriendo` | `sudo systemctl start postgresql`                            |

### Solo en Windows

| Mensaje                                 | Solución                                                                |
| --------------------------------------- | ----------------------------------------------------------------------- |
| `npm` o `node` no se reconoce           | Cierra y vuelve a abrir PowerShell después de instalar Node.            |
| `npm.ps1` no se puede cargar            | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`                   |
| `PostgreSQL no está corriendo`          | Abre PowerShell como administrador y corre `Start-Service postgresql*`. |
| El firewall pregunta al levantar la API | Puedes cancelar: la app usa `localhost`, que funciona igual.            |
