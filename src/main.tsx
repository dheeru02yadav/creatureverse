import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App';

// Phone-only app. Inside the preview frame, the frame passes safe-area insets.
const qs = new URLSearchParams(location.search);
if (qs.get('sat')) document.documentElement.style.setProperty('--sat', qs.get('sat') + 'px');
if (qs.get('sab')) document.documentElement.style.setProperty('--sab', qs.get('sab') + 'px');
// On a wide screen (not inside the preview iframe) show the phone preview instead.
if (window.top === window.self && window.innerWidth > 700 && !qs.has('nopreview')) {
  location.replace(import.meta.env.BASE_URL + 'preview.html?path=' + encodeURIComponent(location.pathname) + (qs.get('seed') ? '&seed=' + qs.get('seed') : ''));
}
import './game/dev';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
