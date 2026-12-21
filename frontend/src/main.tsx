// Punto de entrada: monta React con el store de Redux.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import App from './App.tsx';
import { store } from './app/store.ts';
import './index.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Falta el elemento #root en index.html.');
}

createRoot(container).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
);
