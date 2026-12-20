// Formulario para crear un post. Toca: su propio estado y el store (despacha addPost).
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addPost, selectPostsStatus } from './postsSlice.js';

export default function PostForm() {
  const dispatch = useDispatch();
  const listReady = useSelector(selectPostsStatus) === 'succeeded';
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Sin guardar dos veces, sin campos vacíos y solo con la lista ya cargada.
  const canSubmit =
    listReady && !saving && nombre.trim() !== '' && descripcion.trim() !== '';

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      // unwrap() hace que, si la API responde error, se lance aquí y se pueda mostrar.
      await dispatch(addPost({ nombre, descripcion })).unwrap();
      setNombre('');
      setDescripcion('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="post-form" onSubmit={handleSubmit}>
      <input
        aria-label="Nombre"
        placeholder="Nombre"
        value={nombre}
        onChange={(event) => setNombre(event.target.value)}
      />
      <input
        aria-label="Descripción"
        placeholder="Descripción"
        value={descripcion}
        onChange={(event) => setDescripcion(event.target.value)}
      />
      <button type="submit" disabled={!canSubmit}>
        {saving ? 'Creando…' : 'Crear'}
      </button>
      {error && (
        <p className="form-error" role="alert">
          No se pudo crear el post: {error}
        </p>
      )}
    </form>
  );
}
