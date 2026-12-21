// Estado de los posts en Redux: lista, carga, error y filtro. Toca: el store y la API.
import {
  createAsyncThunk,
  createSelector,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import {
  ApiError,
  createPost,
  deletePost,
  fetchAllPosts,
  type Post,
  type PostInput,
} from '../../api/postsApi.ts';
import type { RootState } from '../../app/store.ts';

// idle: nunca se pidió · loading: pidiendo · succeeded: llegó · failed: falló
type Status = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface PostsState {
  items: Post[];
  status: Status;
  error: string | null;
  // Texto del filtro ya aplicado (sin espacios en los bordes). Vacío: se ven todos.
  filter: string;
}

/** Lo que entrega removePost cuando falla: el status permite saber si fue un 404. */
export interface RemoveFailure {
  status: number | undefined;
  message: string;
}

/** Pide la lista completa, solo si nunca se pidió. */
export const fetchPosts = createAsyncThunk<Post[], void, { state: RootState }>(
  'posts/fetchAll',
  () => fetchAllPosts(),
  {
    // StrictMode ejecuta los efectos dos veces en desarrollo: la segunda vez el estado
    // ya no es 'idle', así que el thunk no corre y no hay segunda llamada.
    condition: (_, { getState }) => getState().posts.status === 'idle',
  },
);

/** Crea un post en la API. El post creado se agrega a la lista, sin volver a pedirla. */
export const addPost = createAsyncThunk('posts/add', (input: PostInput) =>
  createPost(input),
);

/** Borra un post en la API. Si falla, conserva el status para saber si fue un 404. */
export const removePost = createAsyncThunk<
  Post,
  number,
  { rejectValue: RemoveFailure }
>('posts/remove', async (id, { rejectWithValue }) => {
  try {
    return await deletePost(id);
  } catch (error) {
    const failure: RemoveFailure =
      error instanceof ApiError
        ? { status: error.status, message: error.message }
        : { status: undefined, message: String(error) };
    return rejectWithValue(failure);
  }
});

/** Quita un post de la lista por su id. */
function removeFromList(state: PostsState, id: number) {
  state.items = state.items.filter((post) => post.id !== id);
}

const initialState: PostsState = {
  items: [],
  status: 'idle',
  error: null,
  filter: '',
};

const postsSlice = createSlice({
  name: 'posts',
  initialState,
  reducers: {
    setFilter(state, action: PayloadAction<string>) {
      state.filter = action.payload;
    },
  },
  extraReducers: (builder) => {
    // Redux Toolkit usa Immer: se escribe como si se modificara el estado, pero crea uno nuevo.
    builder
      .addCase(fetchPosts.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchPosts.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchPosts.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message ?? 'Error desconocido.';
      })
      // La respuesta del POST trae el post con su id: va al final, como en la lista de la API.
      .addCase(addPost.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      // action.meta.arg es el id con que se llamó a removePost.
      .addCase(removePost.fulfilled, (state, action) => {
        removeFromList(state, action.meta.arg);
      })
      // Un 404 significa que el post ya no está en la base: tampoco debe quedar en la lista.
      .addCase(removePost.rejected, (state, action) => {
        if (action.payload?.status === 404) {
          removeFromList(state, action.meta.arg);
        }
      });
  },
});

export const { setFilter } = postsSlice.actions;
export default postsSlice.reducer;

// Selectores: cómo leen los componentes este estado.
export const selectPosts = (state: RootState) => state.posts.items;
export const selectPostsStatus = (state: RootState) => state.posts.status;
export const selectPostsError = (state: RootState) => state.posts.error;
export const selectFilter = (state: RootState) => state.posts.filter;

/** Posts cuyo nombre contiene el filtro, sin importar mayúsculas. Las tildes sí cuentan. */
export const selectVisiblePosts = createSelector(
  [selectPosts, selectFilter],
  // createSelector recuerda el resultado: solo vuelve a filtrar si cambian la lista o el filtro.
  (posts, filter) => {
    const term = filter.toLocaleLowerCase('es');
    if (term === '') {
      return posts;
    }
    return posts.filter((post) =>
      post.nombre.toLocaleLowerCase('es').includes(term),
    );
  },
);

/** El mensaje de un error que llega de unwrap(): un objeto simple con message. */
export function errorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String(error.message);
  }
  return String(error);
}
