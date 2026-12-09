import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { App } from './app/App';
import { headHtml, orgLd } from './app/head';
import { loadView } from './app/router';
import { ROUTES } from './routes';
import { LEGAL } from './content/legal';

export { ROUTES, LEGAL, orgLd };
/** `data` is given for the pages PHP publishes: a placeholder whose fields are tokens. */
export async function render(path: string, data?: unknown, crumb?: string) {
  const view = await loadView(path, data ?? null);
  return { ground: view.ground, html: renderToString(<App initial={view} />), head: view.head.title ? headHtml(view.head, crumb) : '' };
}
/** The parts of published pages that PHP fills in, by name. */
export const renderParts = async () => Object.fromEntries(Object.entries((await import('./components/Parts')).PARTS).map(([name, el]) => [name, renderToStaticMarkup(el)]));
