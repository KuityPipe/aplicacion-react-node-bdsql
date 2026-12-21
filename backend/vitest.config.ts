// Tests del backend en dos proyectos: unit (sin base de datos) e integration (contra PostgreSQL real).
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // npm run test:coverage: qué partes de src/ ejecutan los tests. lcov es el formato que lee SonarCloud.
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // server.ts solo arranca la app: lo ejercitan Playwright y pytest, que corren la API de verdad.
      exclude: ['src/server.ts'],
      // En lcov, rutas desde la raíz del repo (backend/src/...), que es donde corre SonarCloud.
      reporter: ['text', 'html', ['lcov', { projectRoot: '..' }]],
      // Si la cobertura baja de estos porcentajes, npm run test:coverage falla (y el CI también).
      thresholds: { lines: 90, statements: 90, functions: 95, branches: 80 },
    },
    projects: [
      {
        test: {
          name: 'unit',
          include: ['tests/unit/**/*.test.ts'],
        },
      },
      {
        test: {
          name: 'integration',
          include: ['tests/integration/**/*.test.ts'],
          globalSetup: ['tests/integration/global-setup.ts'],
          // Todos los archivos usan la misma base: corren de a uno para no pisarse.
          fileParallelism: false,
        },
      },
    ],
  },
});
