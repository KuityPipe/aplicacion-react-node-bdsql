// Tabla de posts con sus estados, el filtro y el borrado. Toca: el store (lee y despacha removePost).
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PostRow from './PostRow.jsx';
import {
  removePost,
  selectPosts,
  selectPostsError,
  selectPostsStatus,
  selectVisiblePosts,
} from './postsSlice.js';

export default function PostList() {
  const dispatch = useDispatch();
  const allPosts = useSelector(selectPosts);
  const posts = useSelector(selectVisiblePosts);
  const status = useSelector(selectPostsStatus);
  const error = useSelector(selectPostsError);
  const [notice, setNotice] = useState(null);

  /** Borra un post y deja un aviso si algo sale mal. No lanza errores. */
  async function handleDelete(id) {
    setNotice(null);
    try {
      await dispatch(removePost(id)).unwrap();
    } catch (failure) {
      setNotice(
        failure.status === 404
          ? 'Ese post ya no existía, así que se quitó de la lista.'
          : `No se pudo eliminar el post: ${failure.message}`,
      );
    }
  }

  if (status === 'idle' || status === 'loading') {
    return <p>Cargando…</p>;
  }
  if (status === 'failed') {
    return <p role="alert">No se pudo cargar la lista: {error}</p>;
  }

  // Distingue "no hay ninguno" de "hay, pero el filtro no encontró ninguno".
  let emptyMessage = null;
  if (allPosts.length === 0) {
    emptyMessage = 'No hay posts.';
  } else if (posts.length === 0) {
    emptyMessage = 'No hay posts que coincidan.';
  }

  return (
    <>
      {notice && (
        <p className="list-notice" role="alert">
          {notice}
        </p>
      )}
      {emptyMessage ? (
        <p>{emptyMessage}</p>
      ) : (
        <table className="posts-table">
          <thead>
            <tr>
              <th scope="col">Nombre</th>
              <th scope="col">Descripción</th>
              <th scope="col">Acción</th>
            </tr>
          </thead>
          <tbody>
            {/* La key es el id: así cada fila conserva su identidad (y su estado) al borrar. */}
            {posts.map((post) => (
              <PostRow key={post.id} post={post} onDelete={handleDelete} />
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
