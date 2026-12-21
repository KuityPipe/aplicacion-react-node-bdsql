// Crea el store de Redux con el estado de los posts.
import { configureStore } from '@reduxjs/toolkit';
import postsReducer from '../features/posts/postsSlice.ts';

export const store = configureStore({
  reducer: { posts: postsReducer },
});

// Tipos derivados del store: si se agrega otro reducer, se actualizan solos.
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
