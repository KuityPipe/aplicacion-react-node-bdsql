// Tests del frontend: la misma configuración de Vite, con un DOM simulado (jsdom).
import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}'],
      setupFiles: ['src/test/setup.ts'],
      // npm run test:coverage: qué partes de src/ ejecutan los tests (sin contar los tests ni main.tsx).
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/main.tsx'],
        // En lcov, rutas desde la raíz del repo (backend/src/...), que es donde corre SonarCloud.
        reporter: ['text', 'html', ['lcov', { projectRoot: '..' }]],
        // Si la cobertura baja de estos porcentajes, npm run test:coverage falla (y el CI también).
        thresholds: { lines: 90, statements: 90, functions: 95, branches: 80 },
      },
    },
  }),
);
