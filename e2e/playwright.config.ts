// Pruebas end-to-end: levanta la API y la interfaz de verdad, con su propia base, y las recorre con Chromium.
import { defineConfig, devices } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
// Puertos y base propios: no chocan con la app de desarrollo ni tocan posts_db.
const API_PORT = 3100;
const WEB_PORT = 4173;
const DB_NAME = 'posts_e2e';

export default defineConfig({
  testDir: './tests',
  // En CI falla si quedó un test.only olvidado.
  forbidOnly: !!process.env.CI,
  // Sin reintentos: un test que a veces falla se arregla, no se repite hasta que pase.
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    // Si un test falla, guarda la traza (pasos, red, DOM) para verla con npx playwright show-trace.
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // La base se prepara aquí y no en globalSetup, porque Playwright levanta los servidores antes.
      // La API de NestJS se compila antes de arrancar.
      command:
        'npm run db:setup -w backend && npm run build -w backend && npm run start -w backend',
      cwd: repoRoot,
      url: `http://localhost:${API_PORT}/api/health`,
      env: { PORT: String(API_PORT), DB_NAME },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      // Se prueba la versión de producción (vite build), que es la que recibe el usuario.
      command: `npm run build -w frontend && npm run preview -w frontend -- --port ${WEB_PORT} --strictPort`,
      cwd: repoRoot,
      url: `http://localhost:${WEB_PORT}`,
      env: { API_URL: `http://localhost:${API_PORT}` },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
