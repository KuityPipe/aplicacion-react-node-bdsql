// Crea el store de Redux con el estado de los posts.
import { configureStore } from '@reduxjs/toolkit';
import postsReducer from '../features/posts/postsSlice.ts';

/** Crea un store nuevo. La app usa uno solo; los tests, uno por test para no compartir estado. */
export function makeStore() {
  return configureStore({
    reducer: { posts: postsReducer },
  });
}

export const store = makeStore();

// Tipos derivados del store: si se agrega otro reducer, se actualizan solos.
export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
