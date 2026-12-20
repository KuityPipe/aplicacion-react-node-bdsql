// ESLint del backend: reglas recomendadas para código Node.
import js from '@eslint/js';
import globals from 'globals';
import { defineConfig } from 'eslint/config';

export default defineConfig([
  {
    files: ['**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      // Avisa si se escribe '${x}' con comillas en vez de backticks.
      'no-template-curly-in-string': 'error',
    },
  },
]);
