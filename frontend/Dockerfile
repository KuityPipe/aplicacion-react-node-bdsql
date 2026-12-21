# Imagen de la interfaz en dos etapas. Se construye desde la raíz del repo: docker build -f frontend/Dockerfile .

# Etapa 1: compilar con Node (revisión de tipos y vite build).
FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
COPY e2e/package.json e2e/
RUN npm ci --workspace frontend --no-audit --no-fund
COPY frontend frontend
RUN npm run build --workspace frontend

# Etapa 2: solo los archivos estáticos, servidos por nginx. Node y node_modules no llegan a esta imagen.
FROM nginx:1.30-alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
EXPOSE 80
