// npm run check:links: every internal link, hash target and asset in every page of dist/ resolves. Needs the preview (it publishes the catalogue).
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve(import.meta.dirname, '../dist'), bad = new Set();
await (await fetch(`${process.env.BASE ?? 'http://127.0.0.1:4540'}/api/catalog.php`)).arrayBuffer();
const files = fs.readdirSync(DIST, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(DIST, path.join(e.parentPath, e.name)));
const pages = files.filter((f) => f.endsWith('index.html') && !f.startsWith('private/'));
const html = new Map(pages.map((f) => [f, fs.readFileSync(`${DIST}/${f}`, 'utf8')]));
const ids = new Map([...html].map(([f, h]) => [f, new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
let n = 0;
const check = (from, url, load = false) => {
  if (/^(https?:|mailto:|tel:|data:|blob:)/.test(url)) { if (load && /^http/.test(url)) bad.add(`${from}: loads from another site: ${url}`); if (/aemctech\.com\/wp-/.test(url)) bad.add(`${from}: points at the old site: ${url}`); return; }
  n++;
  const [p0, hash] = url.replace(/&amp;/g, '&').split('#'), p = decodeURI(p0.split('?')[0]);
  if (p && !p.startsWith('/')) { bad.add(`${from}: not root-relative: ${url}`); return; }
  const target = !p ? from : p.endsWith('/') ? `${p.slice(1)}index.html` : p.slice(1);
  if (!files.includes(target)) { bad.add(`${from}: ${url} does not exist`); return; }
  if (hash && !ids.get(target)?.has(hash)) bad.add(`${from}: ${url} has no such place`);
};
for (const [f, h] of html) {
  const body = h.replace(/<script type="application\/(?:json|ld\+json)"[\s\S]*?<\/script>/g, '');
  for (const m of body.matchAll(/\s(href|src|poster)="([^"]*)"/g)) check(f, m[2], m[1] !== 'href');
  for (const m of body.matchAll(/\s(?:imagesrcset|srcset)="([^"]*)"/gi)) for (const s of m[1].split(/,\s+/)) check(f, s.trim().split(' ')[0], true);
  for (const m of body.matchAll(/http-equiv="refresh" content="0; ?url=([^"]+)"/g)) check(f, m[1]);
  for (const m of h.matchAll(/property="og:image" content="https:\/\/aemctech\.com([^"]+)"/g)) check(f, m[1]);
}
for (const f of files.filter((x) => /^sitemap.*\.xml$/.test(x))) for (const m of fs.readFileSync(`${DIST}/${f}`, 'utf8').matchAll(/<loc>https:\/\/aemctech\.com([^<]+)<\/loc>/g)) check(f, m[1]);
for (const b of bad) console.log(`FAIL ${b}`);
console.log(`check:links: ${pages.length} pages, ${n} links, ${bad.size} broken`);
process.exit(bad.size ? 1 : 0);
