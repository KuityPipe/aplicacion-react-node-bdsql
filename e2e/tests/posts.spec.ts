// Recorridos completos en el navegador: interfaz, API y base de datos reales.
import { expect, test, type Page } from '@playwright/test';

/** Un nombre que ningún otro test usa: así los tests no dependen del orden ni se pisan en paralelo. */
function uniqueName(label: string): string {
  const suffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return `${label} ${suffix}`;
}

const nameInput = (page: Page) =>
  page.getByRole('textbox', { name: 'Nombre', exact: true });
const descriptionInput = (page: Page) =>
  page.getByRole('textbox', { name: 'Descripción' });
const filterInput = (page: Page) =>
  page.getByRole('textbox', { name: 'Filtro de nombre' });
const rowOf = (page: Page, text: string) =>
  page.getByRole('row').filter({ hasText: text });
// Las filas con celdas: todas menos la del encabezado.
const dataRows = (page: Page) =>
  page.getByRole('row').filter({ has: page.getByRole('cell') });

/** Abre la app y espera a que la tabla esté cargada. */
async function openApp(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('table')).toBeVisible();
}

/** Crea un post desde el formulario y espera a que aparezca en la tabla. La descripción también debe ser única. */
async function createPost(
  page: Page,
  nombre: string,
  descripcion = `Descripción de ${nombre}`,
) {
  await nameInput(page).fill(nombre);
  await descriptionInput(page).fill(descripcion);
  await page.getByRole('button', { name: 'Crear' }).click();
  await expect(rowOf(page, nombre)).toBeVisible();
}

/** Cuenta los GET a /api/posts que hace la página desde ahora. */
function countListRequests(page: Page): () => number {
  let count = 0;
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (request.method() === 'GET' && pathname === '/api/posts') {
      count++;
    }
  });
  return () => count;
}

test('pide la lista completa una sola vez por cada carga de la vista', async ({
  page,
}) => {
  const listRequests = countListRequests(page);

  await openApp(page);
  expect(listRequests()).toBe(1);

  await page.reload();
  await expect(page.getByRole('table')).toBeVisible();
  expect(listRequests()).toBe(2);
});

test('muestra los posts de prueba, del más antiguo al más nuevo', async ({
  page,
}) => {
  await openApp(page);

  await expect(dataRows(page).first()).toContainText(
    'Pirámide de pruebas en la práctica',
  );
  await expect(
    rowOf(page, 'Selectores resistentes en Playwright'),
  ).toContainText('Buscar por rol y por etiqueta');
});

test('crea un post: aparece al final y sigue ahí al recargar', async ({
  page,
}) => {
  const nombre = uniqueName('Crear');
  await openApp(page);

  await createPost(page, nombre, 'Guardado en la base');

  await expect(page.getByRole('row').last()).toContainText(nombre);
  await expect(nameInput(page)).toHaveValue('');
  await page.reload();
  await expect(rowOf(page, nombre)).toContainText('Guardado en la base');
});

test('elimina el post de su fila y no vuelve al recargar', async ({ page }) => {
  const nombre = uniqueName('Eliminar');
  await openApp(page);
  await createPost(page, nombre);

  await rowOf(page, nombre).getByRole('button', { name: 'Eliminar' }).click();

  await expect(rowOf(page, nombre)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('table')).toBeVisible();
  await expect(rowOf(page, nombre)).toHaveCount(0);
});

test('filtra por nombre con Buscar y con Enter, sin volver a llamar a la API', async ({
  page,
}) => {
  const prefix = uniqueName('Filtro');
  const listRequests = countListRequests(page);
  await openApp(page);
  await createPost(page, `${prefix} uno`);
  await createPost(page, `${prefix} dos`);

  await filterInput(page).fill(`  ${prefix.toUpperCase()}  `);
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(dataRows(page)).toHaveCount(2);

  await filterInput(page).fill(`${prefix} dos`);
  await filterInput(page).press('Enter');
  await expect(dataRows(page)).toHaveCount(1);

  await filterInput(page).fill('');
  await filterInput(page).press('Enter');
  await expect(rowOf(page, 'Pirámide de pruebas en la práctica')).toBeVisible();
  expect(listRequests()).toBe(1);
});

test('mantiene Crear deshabilitado con campos vacíos o con solo espacios', async ({
  page,
}) => {
  await openApp(page);
  const create = page.getByRole('button', { name: 'Crear' });

  await expect(create).toBeDisabled();
  await nameInput(page).fill('   ');
  await descriptionInput(page).fill('Texto');
  await expect(create).toBeDisabled();
  await nameInput(page).fill('Nombre');
  await expect(create).toBeEnabled();
});

test('no deja crear un post con un nombre que ya existe', async ({ page }) => {
  const nombre = uniqueName('Repetido');
  await openApp(page);
  await createPost(page, nombre);

  await nameInput(page).fill(`  ${nombre.toUpperCase()}  `);
  await descriptionInput(page).fill(`Otra descripción de ${nombre}`);
  await page.getByRole('button', { name: 'Crear' }).click();

  await expect(page.getByRole('alert')).toHaveText(
    'No se pudo crear el post: Ya existe un post con ese nombre.',
  );
  await expect(rowOf(page, nombre)).toHaveCount(1);
});

test('muestra el error de validación que responde la API', async ({ page }) => {
  await openApp(page);

  await nameInput(page).fill('n'.repeat(101));
  await descriptionInput(page).fill('Texto');
  await page.getByRole('button', { name: 'Crear' }).click();

  await expect(page.getByRole('alert')).toHaveText(
    'No se pudo crear el post: El campo nombre no puede superar los 100 caracteres.',
  );
});

test('muestra el HTML como texto y no ejecuta scripts', async ({ page }) => {
  const nombre = uniqueName('<img src=x onerror=alert(1)>');
  // Si el navegador abriera un alert, el test falla aquí.
  page.on('dialog', (dialog) => {
    throw new Error(`Se ejecutó código del post: ${dialog.message()}`);
  });
  await openApp(page);

  await createPost(page, nombre);

  // exact: la descripción por defecto también contiene el nombre.
  await expect(
    page.getByRole('cell', { name: nombre, exact: true }),
  ).toBeVisible();
  await expect(page.locator('table img')).toHaveCount(0);
});

test('si otra pestaña ya borró el post, lo quita de la lista y avisa', async ({
  page,
  context,
}) => {
  const nombre = uniqueName('Otra pestaña');
  await openApp(page);
  await createPost(page, nombre);
  const otherTab = await context.newPage();
  await openApp(otherTab);

  await rowOf(otherTab, nombre)
    .getByRole('button', { name: 'Eliminar' })
    .click();
  await expect(rowOf(otherTab, nombre)).toHaveCount(0);
  await rowOf(page, nombre).getByRole('button', { name: 'Eliminar' }).click();

  await expect(page.getByRole('alert')).toHaveText(
    'Ese post ya no existía, así que se quitó de la lista.',
  );
  await expect(rowOf(page, nombre)).toHaveCount(0);
});
