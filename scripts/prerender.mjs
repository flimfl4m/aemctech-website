// Writes every static page, the four publisher templates, the old-address stubs and the default pages and sitemaps.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { guardSource } from './guard.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIST = `${ROOT}/dist`;
const { render, renderParts, ROUTES, LEGAL, orgLd } = await import(`${ROOT}/.ssr/entry-server.js`);
const manifest = JSON.parse(fs.readFileSync(`${DIST}/.vite/manifest.json`, 'utf8'));
const shell = fs.readFileSync(`${DIST}/index.html`, 'utf8');
const r = JSON.parse(fs.readFileSync(`${ROOT}/src/content/reserved.json`, 'utf8'));
const reserved = [...r.routes, ...Object.keys(r.stubs), ...r.system];
const known = [...new Set(reserved.filter((n) => !n.includes('/') && n !== 'x-template'))];
const guard = guardSource(known);
const sha = crypto.createHash('sha256').update(guard).digest('base64');
const csp = `default-src 'self'; script-src 'self' 'sha256-${sha}'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self'; connect-src 'self'; frame-src https://www.youtube-nocookie.com https://player.vimeo.com; object-src 'none'; base-uri 'self'; form-action 'self'`;
const font = (n) => `/${Object.values(manifest).find((m) => m.file?.includes(n))?.file ?? (() => { throw new Error(`font ${n}`); })()}`;
const fonts = ['archivo-118', 'plex-sans-400'].map((n) => `<link rel="preload" as="font" type="font/woff2" href="${font(n)}" crossorigin>`).join('');
const write = (f, s) => { fs.mkdirSync(path.dirname(`${DIST}/${f}`), { recursive: true }); fs.writeFileSync(`${DIST}/${f}`, s); };

/** The route's own chunk and what it imports, so nothing waits for a second round trip. */
function preloads(name) {
  const page = { oled: 'Note', flcos: 'Note', processors: 'Note', 404: 'NotFound', legal: 'Legal' }[name] ?? name[0].toUpperCase() + name.slice(1);
  const seen = new Set(), walk = (k) => { if (seen.has(k) || !manifest[k]) return; seen.add(k); (manifest[k].imports ?? []).forEach(walk); };
  walk(`src/pages/${page}.tsx`);
  const main = new Set(); const w2 = (k) => { if (main.has(k) || !manifest[k]) return; main.add(k); (manifest[k].imports ?? []).forEach(w2); }; w2('index.html');
  return [...seen].filter((k) => !main.has(k)).map((k) => `<link rel="modulepreload" href="/${manifest[k].file}" crossorigin>`).join('');
}
const build = (o) => shell
  .replace('data-path="/" data-render="dev"', () => `data-path="${o.path}" data-render="${o.mode}"`)
  .replace('content="#f4f6fa"', o.ground === 'night' ? 'content="#060d20"' : 'content="#f4f6fa"')
  .replace('<!--app-guard-->', () => `<meta http-equiv="Content-Security-Policy" content="${csp}"><script>${guard}</script>`)
  .replace('<!--app-head-->', () => o.head + orgLd() + fonts + preloads(o.name))
  .replace('<!--app-html-->', () => o.html).replace('<!--app-data-->', () => o.data ?? '');

const CRUMB = { about: 'About Us', oled: 'oLED Displays', flcos: 'FLCOS Displays', processors: 'Next Level Media Processors', engineering: 'Engineering', markets: 'Markets', contact: 'Contact Us' };
const T = {
  products: { html: '<!--slot:catalog-->', docsHtml: '<!--slot:docs-->', categories: [], prices: {} }, news: { listHtml: '<!--slot:list-->', latest: [] },
  product: { slug: '%%SLUG%%', name: '%%NAME%%', size: '%%SIZE%%', sku: '%%SKU%%', summary: '%%SUMMARY%%', category: { slug: '%%CATEGORY_SLUG%%', name: '%%CATEGORY%%' }, specs: [], images: [], price: null, fov: null, video: '', head: {}, mediaHtml: '<!--slot:media-->', highlightsHtml: '<!--slot:highlights-->', buyHtml: '<!--slot:buy-->', detailsHtml: '<!--slot:details-->' },
  post: { slug: '%%SLUG%%', title: '%%TITLE%%', date: '%%DATE%%', iso: '%%DATE_ISO%%', video: '', head: {}, coverHtml: '<!--slot:cover-->', bodyHtml: '<!--slot:body-->' },
};
const templates = [];
let pages = 0;
for (const route of ROUTES) {
  if (route.slots) {
    const { html, ground } = await render(route.path, T[route.name]);
    write(`private/templates/${route.name}.html`, build({ path: '%%PAGE_PATH%%', mode: 'published', head: '<!--slot:head-->', html, data: '<!--slot:data-->', name: route.name, ground }));
    templates.push(`${route.name}.html`);
    if (route.match) continue;
    // Until PHP publishes, the address exists and the app asks the API itself.
    const d = await render(route.path, undefined, route.name === 'news' ? 'News' : 'Products');
    write(`${route.name}/index.html`, build({ path: route.path, mode: 'published', head: d.head, html: d.html, name: route.name, ground }));
  } else {
    const { html, head, ground } = await render(route.path, undefined, CRUMB[route.name] ?? LEGAL.find((l) => l.path === route.path)?.name);
    write(`${route.path.slice(1)}index.html`, build({ path: route.path, mode: 'hydrate', head, html, name: route.name, ground }));
  }
  pages++;
}
// What PHP puts into those pages so that they are complete before React arrives (src/components/Parts.tsx).
for (const [name, html] of Object.entries(await renderParts())) {
  write(`private/templates/part-${name}.html`, html);
  templates.push(`part-${name}.html`);
  for (const [, f] of html.matchAll(/\/(assets\/[\w.-]+)/g)) if (!fs.existsSync(`${DIST}/${f}`)) fs.copyFileSync(`${ROOT}/.ssr/${f}`, `${DIST}/${f}`);
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
for (const [from, to] of Object.entries(r.stubs)) write(`${from}/index.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Moved | AEMC Technologies</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${esc(to)}"><link rel="canonical" href="https://aemctech.com${esc(to.split('#')[0])}"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><p>This page has moved: <a href="${esc(to)}">continue</a>.</p></body></html>\n`);
const map = (list) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list.map((p) => `  <url><loc>https://aemctech.com${p}</loc></url>\n`).join('')}</urlset>\n`;
write('sitemap-pages.xml', map(ROUTES.filter((x) => x.sitemap).map((x) => x.path)));
write('sitemap-products.xml', map(['/products/']));
write('sitemap-news.xml', map(['/news/']));
write('private/reserved.tmp.json', JSON.stringify({ templates, reserved }));
// The admin's font and CSS are its own; Vite's manifest is not for the public.
fs.rmSync(`${DIST}/.vite`, { recursive: true });
console.log(`prerender: ${pages} pages, ${templates.length} templates, ${Object.keys(r.stubs).length} stubs`);
