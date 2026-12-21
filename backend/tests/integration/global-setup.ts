// Corre una vez antes de los tests de integración: crea el rol y la base de pruebas si faltan.
import { ensureRoleAndDatabase } from '../../src/db/setup.ts';
import { describeError } from '../../src/errors.ts';
import { testDatabase } from './test-db.ts';

export default async function setup(): Promise<void> {
  try {
    const { db, admin } = testDatabase();
    await ensureRoleAndDatabase(db, admin);
  } catch (error) {
    throw new Error(
      [
        `No se pudo preparar la base de pruebas: ${describeError(error)}`,
        'Los tests de integración necesitan PostgreSQL corriendo y backend/.env y backend/.env.setup completos.',
        'Para correr solo los unitarios: npm run test:unit -w backend',
      ].join('\n'),
      { cause: error },
    );
  }
}
