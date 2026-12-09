// npm run screens [-- name,name [widths]]: full-page pictures of every template, with the page measuring itself. Needs the preview.
// Reports anything sticking out of the screen, text cut off by its box, and console problems. Pictures and sheets: qa/screens/.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = `${ROOT}/qa/screens`, BASE = process.env.BASE ?? 'http://127.0.0.1:4540';
export const PAGES = { home: '/', about: '/about-us/', products: '/products/', core: '/product/truvision-640-pro/', kit: '/product/truvision-1280-50-kit/', scope: '/product/640-mini/', oledp: '/product/fhd120/', flcosp: '/product/quad-vga-flcd-module/', soc: '/product/erg1045-the-ultimate-thermal-isp-and-ai-processor/', plain: '/product/ighost-protocol/', oled: '/oled-displays/', flcos: '/flcos-displays/', processors: '/next-level-media-processors/', engineering: '/engineering/', markets: '/markets/', news: '/news/', post: '/thermal-cores-and-ai-vision-for-dominance/', contact: '/contact-us/', cart: '/cart/', checkout: '/checkout/', 404: '/404/' };
const names = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : Object.keys(PAGES);
const widths = (process.argv[3] ?? '320,360,412,768,1024,1366,1920').split(',').map(Number);
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--disable-gpu', '--disable-software-rasterizer'] });
let problems = 0;
const job = async (w) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 800 : w < 1100 ? 900 : w < 1500 ? 768 : 1080 }, isMobile: w < 768, hasTouch: w < 768, reducedMotion: 'reduce', deviceScaleFactor: 1 });
  for (const n of names) {
    const page = await ctx.newPage();
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) { problems++; console.log(`${n}@${w}: ${m.type()} ${m.text().slice(0, 300)}`); } });
    page.on('pageerror', (e) => { problems++; console.log(`${n}@${w}: ${String(e).slice(0, 300)}`); });
    await page.goto(BASE + PAGES[n]);
    if (n === 'cart' || n === 'checkout') { await page.evaluate(() => localStorage.setItem('aemc-cart', JSON.stringify({ v: 1, items: { '640-mini': 2, 'ighost-protocol': 1 } }))); await page.reload(); }
    await page.waitForSelector('html[data-app=live]');
    await page.evaluate(async () => { document.documentElement.classList.add('cv-off'); document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; }); await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
    await page.waitForFunction(() => !document.querySelector('[aria-busy=true]'), null, { timeout: 8000 }).catch(() => { problems++; console.log(`${n}@${w}: still loading`); });
    await page.waitForTimeout(250);
    const out = await page.evaluate(() => {
      const bad = [], W = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth > W) bad.push(`page is ${document.documentElement.scrollWidth} wide`);
      for (const e of document.querySelectorAll('main *, header *, footer *')) {
        const s = getComputedStyle(e);
        if (s.visibility === 'hidden' || s.display === 'none' || e.closest('.hp, .sr-only, svg, .menu, .panel, .pub-chips, .pub-scroll, .facts, .soc__bus, .soc__mini b, pre')) continue;
        const r = e.getBoundingClientRect();
        if (r.width && (r.right > W + 1 || r.left < -1) && !e.children.length) bad.push(`${e.tagName}.${String(e.className).slice(0, 30)} sticks out (${Math.round(r.left)}..${Math.round(r.right)}): ${e.textContent.slice(0, 30)}`);
        if (['hidden', 'clip'].includes(s.overflowX) && e.scrollWidth > e.clientWidth + 2 && e.textContent.trim() && e.clientWidth) bad.push(`${e.tagName}.${String(e.className).slice(0, 30)} cuts text`);
      }
      for (const h of document.querySelectorAll('h1, h2, h3, .btn')) {
        if (!h.getClientRects().length) continue;
        for (const t of h.childNodes) if (t.nodeType === 3) for (const m of t.data.matchAll(/\S+/g)) { const g = document.createRange(); g.setStart(t, m.index); g.setEnd(t, m.index + m[0].length); const tops = new Set([...g.getClientRects()].map((x) => Math.round(x.top))); if (tops.size > 1 && !m[0].includes('-')) bad.push(`"${m[0]}" is split in ${h.tagName}`); }
      }
      return [...new Set(bad)].slice(0, 8);
    });
    for (const b of out) { problems++; console.log(`${n}@${w}: ${b}`); }
    await page.screenshot({ path: `${OUT}/${n}-${w}.png`, fullPage: true });
    await page.close();
  }
  await ctx.close();
};
for (const w of widths) await job(w);
await browser.close();
// Contact sheets, cut into readable columns.
for (const w of widths) for (const n of names) {
  const f = `${OUT}/${n}-${w}.png`, tw = w < 768 ? w : 900, col = w < 768 ? 1700 : 2000;
  const { data: img, info } = await sharp(f).resize(tw).png().toBuffer({ resolveWithObject: true }), H = info.height, cols = Math.ceil(H / col);
  const parts = await Promise.all(Array.from({ length: cols }, async (_, i) => ({ input: await sharp(img).extract({ left: 0, top: i * col, width: tw, height: Math.min(col, H - i * col) }).toBuffer(), left: i * (tw + 16), top: 0 })));
  await sharp({ create: { width: cols * (tw + 16), height: Math.min(col, H), channels: 3, background: '#e33' } }).composite(parts).png().toFile(`${OUT}/sheet-${n}-${w}.png`);
}
console.log(`${names.length} pages at ${widths.join(', ')} px: ${problems} problem(s)`);
process.exit(problems ? 1 : 0);
