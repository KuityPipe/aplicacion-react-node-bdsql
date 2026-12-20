// Filtro por nombre: se aplica al presionar Buscar o Enter. Toca: su estado y el store (setFilter).
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { setFilter } from './postsSlice.js';

export default function PostFilter() {
  const dispatch = useDispatch();
  const [text, setText] = useState('');

  // Al ser un formulario, Enter también lo envía.
  function handleSubmit(event) {
    event.preventDefault();
    dispatch(setFilter(text.trim()));
  }

  return (
    <form className="post-filter" role="search" onSubmit={handleSubmit}>
      <input
        aria-label="Filtro de nombre"
        placeholder="Filtro de Nombre"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <button type="submit">Buscar</button>
    </form>
  );
}
