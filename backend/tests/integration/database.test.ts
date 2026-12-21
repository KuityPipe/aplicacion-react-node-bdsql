// El pool real que crea Nest al arrancar: funciona con la base de pruebas y falla rápido si no hay base.
import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { AppModule, configureApp } from '../../src/app.module.ts';
import { codeOf } from '../../src/errors.ts';
import { testDatabase } from './test-db.ts';

const { db } = testDatabase();
const originalEnv = {
  DB_NAME: process.env.DB_NAME,
  DB_PORT: process.env.DB_PORT,
};

// Estos tests cambian variables de entorno: se devuelven a su valor al terminar cada uno.
afterEach(() => {
  for (const [name, value] of Object.entries(originalEnv)) {
    // Asignar undefined a process.env guardaría el texto "undefined": hay que borrarla.
    if (value === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = value;
    }
  }
});

describe('pool de PostgreSQL creado por Nest', () => {
  it('se conecta al arrancar, responde /api/health y se cierra con la app', async () => {
    process.env.DB_NAME = db.database;
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();

    const response = await request(app.getHttpServer() as Server).get(
      '/api/health',
    );

    expect(response.status).toBe(200);
    await app.close();
  });

  it('hace fallar el arranque si la base no responde', async () => {
    // Nada escucha en el puerto 1: la conexión se rechaza de inmediato.
    process.env.DB_PORT = '1';
    let failure: unknown;

    try {
      await Test.createTestingModule({ imports: [AppModule] }).compile();
    } catch (error) {
      failure = error;
    }

    expect(codeOf(failure)).toBe('ECONNREFUSED');
  });
});
