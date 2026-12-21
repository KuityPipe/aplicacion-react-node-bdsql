// Los hooks de apagado del módulo de la base, con un pool falso.
import type pg from 'pg';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DatabaseModule } from '../../src/database/database.module.ts';

function moduleWithFakePool() {
  const end = vi.fn(() => Promise.resolve());
  const databaseModule = new DatabaseModule({ end } as unknown as pg.Pool);
  return { databaseModule, end };
}

describe('DatabaseModule', () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});

  afterEach(() => log.mockClear());

  it('antes de apagar por una señal, avisa que está cerrando', () => {
    const { databaseModule } = moduleWithFakePool();

    databaseModule.beforeApplicationShutdown('SIGTERM');

    expect(log).toHaveBeenCalledWith('SIGTERM recibido: cerrando la API…');
  });

  it('al apagar por una señal, cierra el pool y avisa que terminó', async () => {
    const { databaseModule, end } = moduleWithFakePool();

    await databaseModule.onApplicationShutdown('SIGTERM');

    expect(end).toHaveBeenCalledOnce();
    expect(log).toHaveBeenCalledWith('API cerrada.');
  });

  it('al cerrar la app desde un test, cierra el pool sin escribir en el log', async () => {
    const { databaseModule, end } = moduleWithFakePool();

    databaseModule.beforeApplicationShutdown();
    await databaseModule.onApplicationShutdown();

    expect(end).toHaveBeenCalledOnce();
    expect(log).not.toHaveBeenCalled();
  });
});
