# Imagen de la API con NestJS, en dos etapas. Se construye desde la raíz del repo: docker build -f backend/Dockerfile .

# Etapa 1: compilar el TypeScript. NestJS necesita compilar sus decoradores.
FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
COPY e2e/package.json e2e/
RUN npm ci --workspace backend --no-audit --no-fund
COPY backend backend
RUN npm run build --workspace backend

# Etapa 2: solo las dependencias de producción, el código compilado y lo que usa db:setup.
FROM node:26-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
COPY e2e/package.json e2e/
RUN npm ci --workspace backend --omit=dev --no-audit --no-fund
COPY --from=build /app/backend/dist backend/dist
# db:setup corre sin compilar (no usa decoradores): necesita su script, los .ts que importa y los .sql.
COPY backend/scripts backend/scripts
COPY backend/src backend/src
COPY backend/db backend/db
# COPY conserva los permisos que los archivos tienen en tu disco. Si alguno no es legible
# para todos (por ejemplo, 600), el usuario node no podría abrirlo: se corrige aquí.
# a+rX: lectura para todos y, solo en carpetas, permiso para entrar.
RUN chmod -R a+rX backend/dist backend/scripts backend/src backend/db

WORKDIR /app/backend
ENV NODE_ENV=production
# El usuario node viene en la imagen oficial: la API no corre como root.
USER node
EXPOSE 3000

# node directo y no npm start: así node recibe el SIGTERM de docker stop y se apaga en orden.
CMD ["node", "dist/main.js"]
