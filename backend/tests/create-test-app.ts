// Arma la app de Nest para los tests igual que main.ts, pero con las dependencias que cada test elija.
import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import type pg from 'pg';
import { AppModule, configureApp } from '../src/app.module.ts';
import {
  CHECK_DATABASE,
  PG_POOL,
  type CheckDatabase,
} from '../src/database/database.module.ts';
import { POSTS_REPOSITORY } from '../src/posts/posts.controller.ts';
import type { PostsRepository } from '../src/posts/posts.types.ts';

interface TestDependencies {
  /** Un pool real (integración). Si no se pasa, uno falso que no se conecta a nada. */
  pool?: pg.Pool;
  postsRepository?: PostsRepository;
  checkDatabase?: CheckDatabase;
}

export interface TestApp {
  app: INestApplication;
  /** El servidor HTTP, para pasárselo a supertest. */
  server: Server;
}

/** Pool falso para los tests unitarios: solo hace falta que se pueda cerrar. */
const fakePool = { end: () => Promise.resolve() } as unknown as pg.Pool;

export async function createTestApp(deps: TestDependencies): Promise<TestApp> {
  // overrideProvider reemplaza una dependencia sin tocar el código de la app: es la inyección de dependencias de Nest.
  let builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PG_POOL)
    .useValue(deps.pool ?? fakePool);
  if (deps.postsRepository) {
    builder = builder
      .overrideProvider(POSTS_REPOSITORY)
      .useValue(deps.postsRepository);
  }
  if (deps.checkDatabase) {
    builder = builder
      .overrideProvider(CHECK_DATABASE)
      .useValue(deps.checkDatabase);
  }
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication({ logger: false });
  configureApp(app);
  await app.init();
  return { app, server: app.getHttpServer() as Server };
}
