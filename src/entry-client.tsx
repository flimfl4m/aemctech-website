import './styles/main.css';
import './styles/drawings.css';
import './styles/published.css';
import './styles/news.css';
import './styles/pages.css';
import './styles/plain.css';
import './styles/home.css';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './app/App';
import { applyHead } from './app/head';
import { loadView, type View } from './app/router';
import { NotFound } from './lib/api';
import { findRoute } from './routes';

const html = document.documentElement;
const root = document.getElementById('root')!;

async function start() {
  const path = location.pathname;
  const mode = html.classList.contains('is-fallback') ? 'fallback' : html.dataset.render;
  let given: any;
  if (mode === 'published') {
    const el = document.getElementById('page-data');
    if (el) {
      given = JSON.parse(el.textContent!);
      // PHP's HTML is already in the page: React keeps exactly those strings.
      for (const [field, slot] of Object.entries(findRoute(path)?.route.slots ?? {})) given[field] = root.querySelector(`[data-slot="${slot}"]`)?.innerHTML ?? '';
    }
  }
  let view: View;
  try { view = await loadView(path, given); } catch (e) {
    if (e instanceof NotFound) { location.replace('/404/'); return; }
    if (mode === 'fallback') { location.replace('/contact-us/'); return; }
    throw e;
  }
  if (view.path !== path) history.replaceState(history.state, '', view.path + location.search + location.hash);
  if (mode === 'hydrate' || (mode === 'published' && given)) {
    hydrateRoot(root, <App initial={view} />, { onRecoverableError: (e) => console.error('Hydration problem', e) });
  } else {
    root.replaceChildren();
    createRoot(root).render(<App initial={view} />);
    applyHead(view.head);
    html.classList.remove('is-fallback');
  }
  sessionStorage.removeItem('aemc-heal');
}
start();
