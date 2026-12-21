// Formulario para crear un post. Toca: su propio estado y el store (despacha addPost).
import { useState, type FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks.ts';
import { addPost, errorMessage, selectPostsStatus } from './postsSlice.ts';

export default function PostForm() {
  const dispatch = useAppDispatch();
  const listReady = useAppSelector(selectPostsStatus) === 'succeeded';
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sin guardar dos veces, sin campos vacíos y solo con la lista ya cargada.
  const canSubmit =
    listReady && !saving && nombre.trim() !== '' && descripcion.trim() !== '';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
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
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="post-form" onSubmit={(event) => void handleSubmit(event)}>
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
