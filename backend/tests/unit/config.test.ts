// Lectura de la configuración desde variables de entorno.
import { describe, expect, it } from 'vitest';
import { readAdminConfig, readDbConfig, readPort } from '../../src/config.ts';

const dbEnv = {
  DB_HOST: 'localhost',
  DB_PORT: '5432',
  DB_NAME: 'posts_db',
  DB_USER: 'posts_app',
  DB_PASSWORD: 'clave',
};

describe('readDbConfig', () => {
  it('arma la conexión con el puerto como número', () => {
    expect(readDbConfig(dbEnv)).toEqual({
      host: 'localhost',
      port: 5432,
      database: 'posts_db',
      user: 'posts_app',
      password: 'clave',
    });
  });

  it('nombra todas las variables que faltan y dónde van', () => {
    expect(() => readDbConfig({ DB_HOST: 'localhost', DB_NAME: '' })).toThrow(
      'Faltan variables: DB_PORT, DB_NAME, DB_USER, DB_PASSWORD. En local van en backend/.env.',
    );
  });
});

describe('readAdminConfig', () => {
  it('lee el usuario y la clave del administrador', () => {
    expect(
      readAdminConfig({ DB_ADMIN_USER: 'postgres', DB_ADMIN_PASSWORD: 'x' }),
    ).toEqual({ user: 'postgres', password: 'x' });
  });

  it('indica que esas variables van en backend/.env.setup', () => {
    expect(() => readAdminConfig({ DB_ADMIN_USER: 'postgres' })).toThrow(
      'Faltan variables: DB_ADMIN_PASSWORD. En local van en backend/.env.setup.',
    );
  });
});

describe('readPort', () => {
  it('usa 3000 si PORT no está definido', () => {
    expect(readPort({})).toBe(3000);
  });

  it('usa PORT si está definido', () => {
    expect(readPort({ PORT: '3100' })).toBe(3100);
  });
});
