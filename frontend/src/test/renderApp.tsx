// Renderiza la app completa como en main.tsx (StrictMode + store), pero con la API falsa.
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { Provider } from 'react-redux';
import { vi } from 'vitest';
import App from '../App.tsx';
import { makeStore } from '../app/store.ts';
import type { FakeApi } from './fakeApi.ts';

export function renderApp(api: FakeApi) {
  vi.stubGlobal('fetch', api.fetch);
  const user = userEvent.setup();
  render(
    <StrictMode>
      <Provider store={makeStore()}>
        <App />
      </Provider>
    </StrictMode>,
  );
  return { user };
}

/** Los nombres de las filas de la tabla, en orden (sin el encabezado). */
export function visibleNames(): string[] {
  const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
  return rows.map(
    (row) => within(row).getAllByRole('cell')[0]?.textContent ?? '',
  );
}

/** El botón Eliminar de la fila número index (desde 0). */
export function deleteButtonAt(index: number): HTMLElement {
  const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
  const row = rows[index];
  if (!row) {
    throw new Error(`No existe la fila ${index}.`);
  }
  return within(row).getByRole('button', { name: /Elimina/ });
}
