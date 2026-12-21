// El reducer y los selectores como funciones puras: sin React, sin DOM y sin red.
import { describe, expect, it } from 'vitest';
import type { Post } from '../../api/postsApi.ts';
import type { RootState } from '../../app/store.ts';
import postsReducer, {
  removePost,
  selectVisiblePosts,
  setFilter,
  type PostsState,
} from './postsSlice.ts';

const posts: Post[] = [
  { id: 1, nombre: 'POST 1', descripcion: 'a' },
  { id: 2, nombre: 'Otro', descripcion: 'b' },
];

function stateWith(partial: Partial<PostsState>): PostsState {
  return {
    items: posts,
    status: 'succeeded',
    error: null,
    filter: '',
    ...partial,
  };
}

const root = (posts: PostsState): RootState => ({ posts });

describe('selectVisiblePosts', () => {
  it('con el filtro vacío devuelve la misma lista, sin copiarla', () => {
    const state = root(stateWith({}));

    expect(selectVisiblePosts(state)).toBe(state.posts.items);
  });

  it('devuelve el mismo resultado mientras no cambien la lista ni el filtro', () => {
    const state = root(stateWith({ filter: 'post' }));

    // createSelector memoriza: no vuelve a filtrar, así React no re-renderiza de más.
    expect(selectVisiblePosts(state)).toBe(selectVisiblePosts(state));
    expect(selectVisiblePosts(state)).toEqual([posts[0]]);
  });
});

describe('postsReducer', () => {
  it('setFilter guarda el texto del filtro', () => {
    expect(postsReducer(stateWith({}), setFilter('post')).filter).toBe('post');
  });

  it('un 404 al borrar quita el post; otro error lo deja', () => {
    const rejected = (status: number) =>
      removePost.rejected(null, 'req-1', 1, { status, message: 'x' });

    expect(postsReducer(stateWith({}), rejected(404)).items).toEqual([
      posts[1],
    ]);
    expect(postsReducer(stateWith({}), rejected(500)).items).toEqual(posts);
  });
});
