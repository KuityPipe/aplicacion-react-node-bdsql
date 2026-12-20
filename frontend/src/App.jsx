// Pantalla principal: filtro, lista y formulario. Toca: el store (pide la lista al cargar).
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import PostFilter from './features/posts/PostFilter.jsx';
import PostForm from './features/posts/PostForm.jsx';
import PostList from './features/posts/PostList.jsx';
import { fetchPosts } from './features/posts/postsSlice.js';
import './App.css';

export default function App() {
  const dispatch = useDispatch();

  // Pide la lista al cargar la vista. fetchPosts evita solo la segunda llamada.
  useEffect(() => {
    dispatch(fetchPosts());
  }, [dispatch]);

  return (
    <main className="app">
      <h1>Posts</h1>
      <PostFilter />
      <PostList />
      <PostForm />
    </main>
  );
}
