import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // En desarrollo, /api se reenvía a la API de Node: el navegador ve un solo origen y no hay CORS.
    proxy: { '/api': 'http://localhost:3000' },
  },
});
