// Estado de los posts en Redux: lista, estado de carga y error. Toca: el store y la API.
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { createPost, deletePost, fetchAllPosts } from '../../api/postsApi.js';

/** Pide la lista completa, solo si nunca se pidió. */
export const fetchPosts = createAsyncThunk(
  'posts/fetchAll',
  () => fetchAllPosts(),
  {
    // StrictMode ejecuta los efectos dos veces en desarrollo: la segunda vez el estado
    // ya no es 'idle', así que el thunk no corre y no hay segunda llamada.
    condition: (_, { getState }) => getState().posts.status === 'idle',
  },
);

/** Crea un post en la API. El post creado se agrega a la lista, sin volver a pedirla. */
export const addPost = createAsyncThunk('posts/add', (input) =>
  createPost(input),
);

/** Borra un post en la API. Si falla, conserva el status para saber si fue un 404. */
export const removePost = createAsyncThunk(
  'posts/remove',
  async (id, { rejectWithValue }) => {
    try {
      return await deletePost(id);
    } catch (error) {
      return rejectWithValue({ status: error.status, message: error.message });
    }
  },
);

/** Quita un post de la lista por su id. */
function removeFromList(state, id) {
  state.items = state.items.filter((post) => post.id !== id);
}

const initialState = {
  items: [],
  // idle: nunca se pidió · loading: pidiendo · succeeded: llegó · failed: falló
  status: 'idle',
  error: null,
};

const postsSlice = createSlice({
  name: 'posts',
  initialState,
  reducers: {},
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
        state.error = action.error.message;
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

export default postsSlice.reducer;

// Selectores: cómo leen los componentes este estado.
export const selectPosts = (state) => state.posts.items;
export const selectPostsStatus = (state) => state.posts.status;
export const selectPostsError = (state) => state.posts.error;
