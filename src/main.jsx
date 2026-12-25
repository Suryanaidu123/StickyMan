import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

// Register lightweight offline asset cache on Website only (never in Electron file://)
if (
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  /^https?:$/i.test(window.location.protocol)
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
