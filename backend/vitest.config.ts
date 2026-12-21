// Tests del backend en dos proyectos: unit (sin base de datos) e integration (contra PostgreSQL real).
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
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
