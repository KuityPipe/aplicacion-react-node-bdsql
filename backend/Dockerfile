# Imagen de la API: Node 26 ejecuta el TypeScript directamente, así que no hay paso de build.
# Se construye desde la raíz del repo: docker build -f backend/Dockerfile .
FROM node:26-alpine

WORKDIR /app

# Primero solo los package.json y el lockfile: mientras no cambien, Docker reutiliza la capa de npm ci.
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
COPY e2e/package.json e2e/
# Solo las dependencias de producción del backend: sin TypeScript, Vitest ni ESLint.
RUN npm ci --workspace backend --omit=dev --no-audit --no-fund

COPY backend/src backend/src
COPY backend/scripts backend/scripts
COPY backend/db backend/db
# COPY conserva los permisos que los archivos tienen en tu disco. Si alguno no es legible
# para todos (por ejemplo, 600), el usuario node no podría abrirlo: se corrige aquí.
# a+rX: lectura para todos y, solo en carpetas, permiso para entrar.
RUN chmod -R a+rX backend/src backend/scripts backend/db

WORKDIR /app/backend
ENV NODE_ENV=production
# El usuario node viene en la imagen oficial: la API no corre como root.
USER node
EXPOSE 3000

# node directo y no npm start: así node recibe el SIGTERM de docker stop y se apaga en orden.
CMD ["node", "src/server.ts"]
