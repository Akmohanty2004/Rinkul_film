import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './styles/theme.css';
import { App } from './App.jsx';

const initialData = window.__INITIAL_DATA__ || null;
const rootEl = document.getElementById('root');

const tree = (
  <React.StrictMode>
    <BrowserRouter>
      <App initialData={initialData} />
    </BrowserRouter>
  </React.StrictMode>
);

if (rootEl.hasChildNodes() && rootEl.innerHTML.trim() !== '<!--SSR_APP-->') {
  hydrateRoot(rootEl, tree);
} else {
  createRoot(rootEl).render(tree);
}
