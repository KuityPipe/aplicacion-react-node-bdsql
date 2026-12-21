// ESLint del backend: reglas de JavaScript y, en los .ts, reglas que usan los tipos.
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  // coverage tiene los reportes generados por npm run test:coverage.
  globalIgnores(['coverage']),
  {
    files: ['**/*.{js,ts}'],
    extends: [js.configs.recommended],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      // Avisa si se escribe '${x}' con comillas en vez de backticks.
      'no-template-curly-in-string': 'error',
    },
  },
  {
    // Con los tipos, ESLint detecta por ejemplo una promesa sin await.
    files: ['**/*.ts'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
]);
