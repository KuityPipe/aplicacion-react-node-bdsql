// La pantalla completa desde el punto de vista del usuario: listar, crear, eliminar y filtrar.
import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Post } from './api/postsApi.ts';
import { apiError, createFakeApi, json } from './test/fakeApi.ts';
import { deleteButtonAt, renderApp, visibleNames } from './test/renderApp.tsx';

const mockup: Post[] = [
  { id: 1, nombre: 'POST 1', descripcion: 'Hola como estaán' },
  { id: 2, nombre: 'POST 2', descripcion: 'Hola como estaánsss' },
  { id: 3, nombre: 'POST 2', descripcion: 'Hola como estaánsss' },
];

const nameInput = () => screen.getByRole('textbox', { name: 'Nombre' });
const descriptionInput = () =>
  screen.getByRole('textbox', { name: 'Descripción' });
// Mientras guarda, el mismo botón dice "Creando…".
const createButton = () =>
  screen.getByRole('button', { name: /^(Crear|Creando…)$/ });
const filterInput = () =>
  screen.getByRole('textbox', { name: 'Filtro de nombre' });

describe('listar', () => {
  it('muestra "Cargando…" y después los posts', async () => {
    renderApp(createFakeApi(mockup));

    expect(screen.getByText('Cargando…')).toBeInTheDocument();
    expect(await screen.findByText('POST 1')).toBeInTheDocument();
    expect(visibleNames()).toEqual(['POST 1', 'POST 2', 'POST 2']);
  });

  it('pide la lista una sola vez al cargar, aunque StrictMode repita los efectos', async () => {
    const api = createFakeApi(mockup);
    renderApp(api);

    await screen.findByText('POST 1');

    expect(api.count('GET /api/posts')).toBe(1);
  });

  it('muestra "No hay posts." si la lista está vacía', async () => {
    renderApp(createFakeApi([]));

    expect(await screen.findByText('No hay posts.')).toBeInTheDocument();
  });

  it('avisa si no se puede conectar con la API', async () => {
    const api = createFakeApi(mockup);
    api.nextResponse('GET /api/posts', () =>
      Promise.reject(new TypeError('Failed to fetch')),
    );
    renderApp(api);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo cargar la lista: No se pudo conectar con la API.',
    );
  });

  it('muestra el mensaje de la API si responde con error', async () => {
    const api = createFakeApi(mockup);
    api.nextResponse('GET /api/posts', () =>
      apiError(500, 'INTERNAL_ERROR', 'Error interno del servidor.'),
    );
    renderApp(api);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo cargar la lista: Error interno del servidor.',
    );
  });
});

describe('crear', () => {
  it('agrega el post al final y limpia el formulario, sin volver a pedir la lista', async () => {
    const api = createFakeApi(mockup);
    const { user } = renderApp(api);
    await screen.findByText('POST 1');

    await user.type(nameInput(), 'Nuevo');
    await user.type(descriptionInput(), 'Texto');
    await user.click(createButton());

    expect(await screen.findByText('Nuevo')).toBeInTheDocument();
    expect(visibleNames().at(-1)).toBe('Nuevo');
    expect(nameInput()).toHaveValue('');
    expect(descriptionInput()).toHaveValue('');
    expect(api.count('POST /api/posts')).toBe(1);
    expect(api.count('GET /api/posts')).toBe(1);
  });

  it('deja Crear deshabilitado con campos vacíos o con solo espacios', async () => {
    const { user } = renderApp(createFakeApi(mockup));
    await screen.findByText('POST 1');

    expect(createButton()).toBeDisabled();
    await user.type(nameInput(), '   ');
    await user.type(descriptionInput(), 'Texto');
    expect(createButton()).toBeDisabled();
    await user.type(nameInput(), 'a');
    expect(createButton()).toBeEnabled();
  });

  it('muestra el error de la API y conserva lo escrito', async () => {
    const api = createFakeApi(mockup);
    const { user } = renderApp(api);
    await screen.findByText('POST 1');
    api.nextResponse('POST /api/posts', () =>
      apiError(
        400,
        'VALIDATION_ERROR',
        'El campo nombre no puede superar los 100 caracteres.',
      ),
    );

    await user.type(nameInput(), 'Muy largo');
    await user.type(descriptionInput(), 'Texto');
    await user.click(createButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo crear el post: El campo nombre no puede superar los 100 caracteres.',
    );
    expect(nameInput()).toHaveValue('Muy largo');
    expect(visibleNames()).toHaveLength(3);
  });

  it('muestra el aviso de la API si el nombre ya existe (409)', async () => {
    const api = createFakeApi(mockup);
    const { user } = renderApp(api);
    await screen.findByText('POST 1');
    api.nextResponse('POST /api/posts', () =>
      apiError(409, 'CONFLICT', 'Ya existe un post con ese nombre.'),
    );

    await user.type(nameInput(), 'post 1');
    await user.type(descriptionInput(), 'Otra descripción');
    await user.click(createButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo crear el post: Ya existe un post con ese nombre.',
    );
    expect(nameInput()).toHaveValue('post 1');
    expect(visibleNames()).toHaveLength(3);
  });

  it('crea un solo post aunque se haga doble clic mientras se guarda', async () => {
    const api = createFakeApi(mockup);
    const { user } = renderApp(api);
    await screen.findByText('POST 1');
    // El POST queda pendiente hasta llamar a finish: así el segundo clic llega mientras se guarda.
    let finish: (response: Response) => void = () => {};
    api.nextResponse(
      'POST /api/posts',
      () => new Promise<Response>((resolve) => (finish = resolve)),
    );

    await user.type(nameInput(), 'Una vez');
    await user.type(descriptionInput(), 'Texto');
    await user.dblClick(createButton());

    expect(createButton()).toHaveTextContent('Creando…');
    expect(createButton()).toBeDisabled();
    expect(api.count('POST /api/posts')).toBe(1);
    finish(json(201, { id: 4, nombre: 'Una vez', descripcion: 'Texto' }));
    expect(await screen.findByText('Una vez')).toBeInTheDocument();
  });

  it('muestra el HTML como texto, sin interpretarlo', async () => {
    const { user } = renderApp(createFakeApi(mockup));
    await screen.findByText('POST 1');
    const html = '<img src=x onerror=alert(1)>';

    await user.type(nameInput(), html);
    await user.type(descriptionInput(), 'XSS');
    await user.click(createButton());

    expect(await screen.findByText(html)).toBeInTheDocument();
    expect(screen.getByRole('table').querySelector('img')).toBeNull();
  });
});

describe('eliminar', () => {
  it('borra el post de esa fila por su id, aunque haya nombres repetidos', async () => {
    const api = createFakeApi(mockup);
    const { user } = renderApp(api);
    await screen.findByText('POST 1');

    await user.click(deleteButtonAt(2));

    await waitFor(() => expect(visibleNames()).toHaveLength(2));
    expect(api.calls()).toContain('DELETE /api/posts/3');
    expect(visibleNames()).toEqual(['POST 1', 'POST 2']);
  });

  it('si el post ya no existía (404), lo quita de la lista y avisa', async () => {
    const api = createFakeApi(mockup);
    const { user } = renderApp(api);
    await screen.findByText('POST 1');
    api.nextResponse('DELETE /api/posts/:id', () =>
      apiError(404, 'NOT_FOUND', 'El post no existe.'),
    );

    await user.click(deleteButtonAt(0));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ese post ya no existía, así que se quitó de la lista.',
    );
    expect(visibleNames()).toEqual(['POST 2', 'POST 2']);
  });

  it('si la API no responde, deja la fila y avisa', async () => {
    const api = createFakeApi(mockup);
    const { user } = renderApp(api);
    await screen.findByText('POST 1');
    // 502 sin cuerpo JSON: lo que responde el proxy de Vite con la API apagada.
    api.nextResponse(
      'DELETE /api/posts/:id',
      () => new Response('Bad Gateway', { status: 502 }),
    );

    await user.click(deleteButtonAt(0));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo eliminar el post: No se pudo conectar con la API.',
    );
    expect(visibleNames()).toHaveLength(3);
    expect(deleteButtonAt(0)).toBeEnabled();
  });

  it('muestra "Eliminando…" y deshabilita el botón mientras espera', async () => {
    const api = createFakeApi(mockup);
    const { user } = renderApp(api);
    await screen.findByText('POST 1');
    let finish: (response: Response) => void = () => {};
    api.nextResponse(
      'DELETE /api/posts/:id',
      () => new Promise<Response>((resolve) => (finish = resolve)),
    );

    await user.click(deleteButtonAt(0));

    expect(deleteButtonAt(0)).toHaveTextContent('Eliminando…');
    expect(deleteButtonAt(0)).toBeDisabled();
    finish(json(200, mockup[0]));
    await waitFor(() => expect(visibleNames()).toHaveLength(2));
  });

  it('al borrar el último post muestra "No hay posts."', async () => {
    const { user } = renderApp(createFakeApi([mockup[0] as Post]));
    await screen.findByText('POST 1');

    await user.click(deleteButtonAt(0));

    expect(await screen.findByText('No hay posts.')).toBeInTheDocument();
  });
});

describe('filtrar', () => {
  const posts: Post[] = [
    ...mockup,
    { id: 4, nombre: 'Canción', descripcion: 'Con tilde' },
  ];

  it('filtra por nombre al presionar Buscar, sin llamar a la API', async () => {
    const api = createFakeApi(posts);
    const { user } = renderApp(api);
    await screen.findByText('POST 1');

    await user.type(filterInput(), 'post 2');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    expect(visibleNames()).toEqual(['POST 2', 'POST 2']);
    expect(api.calls()).toEqual(['GET /api/posts']);
  });

  it('filtra con Enter, sin distinguir mayúsculas ni espacios en los bordes', async () => {
    const { user } = renderApp(createFakeApi(posts));
    await screen.findByText('POST 1');

    await user.type(filterInput(), '  pOsT 1  {Enter}');

    expect(visibleNames()).toEqual(['POST 1']);
  });

  it('las tildes sí cuentan', async () => {
    const { user } = renderApp(createFakeApi(posts));
    await screen.findByText('POST 1');

    await user.type(filterInput(), 'cancion{Enter}');
    expect(screen.getByText('No hay posts que coincidan.')).toBeInTheDocument();

    await user.clear(filterInput());
    await user.type(filterInput(), 'canción{Enter}');
    expect(visibleNames()).toEqual(['Canción']);
  });

  it('con el filtro vacío vuelven a verse todos', async () => {
    const { user } = renderApp(createFakeApi(posts));
    await screen.findByText('POST 1');

    await user.type(filterInput(), 'POST 1{Enter}');
    await user.clear(filterInput());
    await user.type(filterInput(), '{Enter}');

    expect(visibleNames()).toHaveLength(4);
  });

  it('un post nuevo que no coincide con el filtro queda oculto hasta limpiarlo', async () => {
    const { user } = renderApp(createFakeApi(posts));
    await screen.findByText('POST 1');
    await user.type(filterInput(), 'POST{Enter}');

    await user.type(nameInput(), 'Otro');
    await user.type(descriptionInput(), 'Texto');
    await user.click(createButton());

    await waitFor(() => expect(nameInput()).toHaveValue(''));
    expect(visibleNames()).toEqual(['POST 1', 'POST 2', 'POST 2']);
    await user.clear(filterInput());
    await user.type(filterInput(), '{Enter}');
    expect(visibleNames().at(-1)).toBe('Otro');
  });
});
