import './game/ui/styles.css';
import { startApp } from './game/ui/app';

const root = document.getElementById('app');
if (root) startApp(root);

// Offline play: the service worker is built with the release and caches every file on first visit.
if (import.meta.env.PROD && 'serviceWorker' in navigator && !new URLSearchParams(location.search).has('e2e')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}
