// Una fila de la tabla con su botón Eliminar. Toca: su propio estado (eliminando o no).
import { useState } from 'react';
import type { Post } from '../../api/postsApi.ts';

interface PostRowProps {
  post: Post;
  /** Borra el post. Nunca lanza: los errores los muestra la lista. */
  onDelete: (id: number) => Promise<void>;
}

export default function PostRow({ post, onDelete }: PostRowProps) {
  const [deleting, setDeleting] = useState(false);

  async function handleClick() {
    setDeleting(true);
    await onDelete(post.id);
    // Si el borrado falló, la fila sigue en pantalla y el botón vuelve a quedar activo.
    setDeleting(false);
  }

  return (
    <tr>
      <td>{post.nombre}</td>
      <td>{post.descripcion}</td>
      <td>
        <button
          type="button"
          onClick={() => void handleClick()}
          disabled={deleting}
        >
          {deleting ? 'Eliminando…' : 'Eliminar'}
        </button>
      </td>
    </tr>
  );
}
