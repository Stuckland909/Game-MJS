import './game/ui/styles.css';
import './game/ui/fonts.css';
import './game/ui/ui-kit.css';
import './game/ui/screens.css';
import cinzel700 from './game/ui/fonts/cinzel-latin-700-normal.woff2?url';
import { startApp } from './game/ui/app';

// The title face is wanted on the first screen. The other two font files load when a screen asks for them.
const preload = document.createElement('link');
preload.rel = 'preload';
preload.as = 'font';
preload.type = 'font/woff2';
preload.crossOrigin = 'anonymous';
preload.href = cinzel700;
document.head.appendChild(preload);

const root = document.getElementById('app');
if (root) startApp(root);

// Offline play: the service worker is built with the release and caches every file on first visit.
if (import.meta.env.PROD && 'serviceWorker' in navigator && !new URLSearchParams(location.search).has('e2e')) {
  window.addEventListener('load', () => {
    try {
      navigator.serviceWorker.register('./sw.js').catch(() => undefined);
    } catch {
      /* a sandboxed frame refuses service workers: the game still plays online */
    }
  });
}
