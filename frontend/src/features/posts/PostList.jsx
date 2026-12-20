// Tabla de posts con sus estados: cargando, error, vacía o con filas. Toca: el store (solo lee).
import { useSelector } from 'react-redux';
import {
  selectPosts,
  selectPostsError,
  selectPostsStatus,
} from './postsSlice.js';

export default function PostList() {
  const posts = useSelector(selectPosts);
  const status = useSelector(selectPostsStatus);
  const error = useSelector(selectPostsError);

  if (status === 'idle' || status === 'loading') {
    return <p>Cargando…</p>;
  }
  if (status === 'failed') {
    return <p role="alert">No se pudo cargar la lista: {error}</p>;
  }
  if (posts.length === 0) {
    return <p>No hay posts.</p>;
  }
  return (
    <table className="posts-table">
      <thead>
        <tr>
          <th scope="col">Nombre</th>
          <th scope="col">Descripción</th>
        </tr>
      </thead>
      <tbody>
        {/* La key es el id: hay nombres repetidos, como los cuatro "POST 2". */}
        {posts.map((post) => (
          <tr key={post.id}>
            <td>{post.nombre}</td>
            <td>{post.descripcion}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
