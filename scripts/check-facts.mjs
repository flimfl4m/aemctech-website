// npm run check:facts: the business facts, forbidden strings, and every price shown against the database. Needs the preview.
import fs from 'node:fs';
import path from 'node:path';
import { sql } from './db-reset.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIST = `${ROOT}/dist`, bad = [];
await (await fetch(`${process.env.BASE ?? 'http://127.0.0.1:4540'}/api/catalog.php`)).arrayBuffer();
const all = fs.readdirSync(DIST, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(DIST, path.join(e.parentPath, e.name)));
const read = (f) => fs.readFileSync(`${DIST}/${f}`, 'utf8');
const plain = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#0?39;/g, "'").replace(/&nbsp;| /g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const stubs = Object.keys(JSON.parse(fs.readFileSync(`${ROOT}/src/content/reserved.json`, 'utf8')).stubs).map((s) => `${s}/index.html`);
const pages = all.filter((f) => f.endsWith('index.html') && !f.startsWith('private/') && f !== 'admin/index.html' && !stubs.includes(f));

const FACTS = ['+1 (602) 284-4777', 'info@advancedemc.com', '12620 N Cave Creek Rd, Phoenix, AZ, 85022'];
for (const f of pages) { const foot = plain(/<footer[\s\S]*<\/footer>/.exec(read(f))?.[0] ?? ''); for (const x of FACTS) if (!foot.includes(x)) bad.push(`${f}: the footer lacks ${x}`); }
const contact = plain(/<main[\s\S]*<\/main>/.exec(read('contact-us/index.html'))[0]);
for (const x of FACTS) if (!contact.includes(x)) bad.push(`contact page lacks ${x}`);

const NEVER = ['Lorem', 'Sourdough', 'Service 1', 'wavebreak', 'midjourney', 'out of 5', 'Erglon Group LTD', 'цm', '六'];
for (const f of [...all.filter((f) => /\.(html|js|css|json|xml|txt|php|svg|webmanifest)$/.test(f)).map((f) => `dist/${f}`), 'database/seed.sql']) { const t = fs.readFileSync(`${ROOT}/${f}`, 'utf8'); for (const w of NEVER) if (t.includes(w)) bad.push(`${f} contains "${w}"`); }
if (sql("SELECT (SELECT COUNT(*) FROM products WHERE CONCAT_WS(' ', name, summary, description_md, specs, spec_tables, highlights) LIKE '%ThruVision%') + (SELECT COUNT(*) FROM categories WHERE CONCAT_WS(' ', name, intro_md, more_md) LIKE '%ThruVision%')").trim() !== '0') bad.push('"ThruVision" is in a product or a line');

const usd = (c) => `$${(c / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
const rows = sql("SELECT slug, IFNULL(price_cents, 0), IFNULL(sale_price_cents, 0) FROM products WHERE status = 'published' AND deleted_at IS NULL").trim().split('\n').map((l) => l.split('\t'));
const allowed = new Map(rows.map(([s, p, q]) => [s, [+p, +q].filter(Boolean).map(usd)]));
const amounts = (t) => [...t.matchAll(/\$\s?\d[\d,]*(?:\.\d+)?/g)].map((m) => m[0]);
for (const [slug, want] of allowed) {
  const f = `product/${slug}/index.html`;
  if (!all.includes(f)) { bad.push(`${f} is not published`); continue; }
  // The product's own part of the page: its related cards show other products' prices.
  const own = plain(read(f).replace(/<article class="pub-card"[\s\S]*?<\/article>/g, ''));
  const got = new Set(amounts(own));
  for (const a of got) if (!want.includes(a)) bad.push(`${f} shows ${a}; the database has ${want.join(', ') || 'no price'}`);
  for (const w of want) if (!got.has(w)) bad.push(`${f} does not show ${w}`);
}
for (const f of pages) for (const m of read(f).matchAll(/<article class="pub-card"[\s\S]*?<\/article>/g)) {
  const slug = /href="\/product\/([^/"]+)\/"/.exec(m[0])?.[1];
  if (!slug) continue;
  const got = amounts(plain(m[0])), want = allowed.get(slug) ?? [];
  if (got.some((a) => !want.includes(a)) || want.some((w) => !got.includes(w))) bad.push(`${f}: the card of ${slug} shows ${got.join(', ') || 'no price'}; the database has ${want.join(', ') || 'no price'}`);
}
for (const b of bad) console.log(`FAIL ${b}`);
console.log(`check:facts: ${pages.length} pages, ${allowed.size} products, ${bad.length} problem(s)`);
process.exit(bad.length ? 1 : 0);
