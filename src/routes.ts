import type { PageModule } from './lib/types';
import { LEGAL } from './content/legal';
import { getCatalog, getNews, getPost, getProduct } from './lib/api';

export interface Route { name: string; path: string; match?: RegExp; load: () => Promise<PageModule>; data?: (slug: string) => Promise<any>; sitemap?: boolean; slots?: Record<string, string> }
/** Order matters: the post route takes any other single-segment address. `slots` marks a page PHP publishes. */
export const ROUTES: Route[] = [
  { name: 'home', path: '/', load: () => import('./pages/Home'), sitemap: true },
  { name: 'about', path: '/about-us/', load: () => import('./pages/About'), sitemap: true },
  { name: 'products', path: '/products/', load: () => import('./pages/Products'), data: () => getCatalog(), slots: { html: 'catalog', docsHtml: 'docs' } },
  { name: 'product', path: '/product/x-template/', match: /^\/product\/([^/]+)\/$/, load: () => import('./pages/Product'), data: getProduct, slots: { mediaHtml: 'media', highlightsHtml: 'highlights', buyHtml: 'buy', detailsHtml: 'details' } },
  { name: 'oled', path: '/oled-displays/', load: () => import('./pages/Note'), sitemap: true },
  { name: 'flcos', path: '/flcos-displays/', load: () => import('./pages/Note'), sitemap: true },
  { name: 'processors', path: '/next-level-media-processors/', load: () => import('./pages/Note'), sitemap: true },
  { name: 'engineering', path: '/engineering/', load: () => import('./pages/Engineering'), sitemap: true },
  { name: 'markets', path: '/markets/', load: () => import('./pages/Markets'), sitemap: true },
  { name: 'news', path: '/news/', load: () => import('./pages/News'), data: () => getNews(), slots: { listHtml: 'list' } },
  { name: 'contact', path: '/contact-us/', load: () => import('./pages/Contact'), sitemap: true },
  { name: 'cart', path: '/cart/', load: () => import('./pages/Cart') },
  { name: 'checkout', path: '/checkout/', load: () => import('./pages/Checkout') },
  ...LEGAL.map((l) => ({ name: 'legal', path: l.path, load: () => import('./pages/Legal'), sitemap: true })),
  { name: '404', path: '/404/', load: () => import('./pages/NotFound') },
  ...(import.meta.env.DEV ? [{ name: 'styleguide', path: '/styleguide/', load: () => import('./pages/Styleguide') }, { name: 'render-core', path: '/render-core/', load: () => import('./pages/RenderCore') }] : []),
  { name: 'post', path: '/x-template/', match: /^\/([a-z0-9][a-z0-9-]*)\/$/, load: () => import('./pages/Post'), data: getPost, slots: { coverHtml: 'cover', bodyHtml: 'body' } },
];
export const findRoute = (path: string): { route: Route; slug: string } | null => {
  for (const route of ROUTES) {
    if (route.path === path) return { route, slug: path.split('/').at(-2) ?? '' };
    const m = route.match?.exec(path);
    if (m) return { route, slug: m[1] };
  }
  return null;
};
