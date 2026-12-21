// Corre antes de cada archivo de tests: matchers del DOM y limpieza entre tests.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  // Desmonta lo que renderizó el test y devuelve fetch a su versión original.
  cleanup();
  vi.unstubAllGlobals();
});
