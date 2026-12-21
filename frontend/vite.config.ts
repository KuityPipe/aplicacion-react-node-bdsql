import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// A dónde se reenvía /api: la API local por defecto. Los tests E2E usan otra, en el puerto 3100.
const apiUrl = process.env.API_URL ?? 'http://localhost:3000';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // En desarrollo, /api se reenvía a la API de Node: el navegador ve un solo origen y no hay CORS.
    // vite preview usa el mismo proxy, porque preview.proxy toma el de server si no se define.
    proxy: { '/api': apiUrl },
  },
});
