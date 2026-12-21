// Pantalla principal: filtro, lista y formulario. Toca: el store (pide la lista al cargar).
import { useEffect } from 'react';
import { useAppDispatch } from './app/hooks.ts';
import PostFilter from './features/posts/PostFilter.tsx';
import PostForm from './features/posts/PostForm.tsx';
import PostList from './features/posts/PostList.tsx';
import { fetchPosts } from './features/posts/postsSlice.ts';
import './App.css';

export default function App() {
  const dispatch = useAppDispatch();

  // Pide la lista al cargar la vista. fetchPosts evita solo la segunda llamada.
  useEffect(() => {
    void dispatch(fetchPosts());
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
