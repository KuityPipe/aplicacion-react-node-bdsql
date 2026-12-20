// Una fila de la tabla con su botón Eliminar. Toca: su propio estado (eliminando o no).
import { useState } from 'react';

export default function PostRow({ post, onDelete }) {
  const [deleting, setDeleting] = useState(false);

  async function handleClick() {
    setDeleting(true);
    // onDelete nunca lanza: los errores los muestra la lista.
    await onDelete(post.id);
    // Si el borrado falló, la fila sigue en pantalla y el botón vuelve a quedar activo.
    setDeleting(false);
  }

  return (
    <tr>
      <td>{post.nombre}</td>
      <td>{post.descripcion}</td>
      <td>
        <button type="button" onClick={handleClick} disabled={deleting}>
          {deleting ? 'Eliminando…' : 'Eliminar'}
        </button>
      </td>
    </tr>
  );
}
