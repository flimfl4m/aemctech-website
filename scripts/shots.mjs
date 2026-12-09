// The home page's film at chosen shares of its scrolling, on desktop and phone: node scripts/shots.mjs [1366x768,390x844] [0,0.25,...]. Needs the preview.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = `${ROOT}/qa/screens/core`, BASE = process.env.BASE ?? 'http://127.0.0.1:4540';
const sizes = (process.argv[2] ?? '1366x768,390x844').split(','), points = (process.argv[3] ?? '0,0.04,0.11,0.25,0.36,0.5,0.6,0.7,0.85,0.9,1').split(',').map(Number);
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const size of sizes) {
  const [w, h] = size.split('x').map(Number), phone = w < 768;
  const page = await b.newPage({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) console.log(size, m.text().slice(0, 300)); });
  page.on('pageerror', (e) => console.log(size, String(e)));
  await page.goto(`${BASE}/`);
  await page.waitForSelector('.film[data-live]', { state: 'attached', timeout: 60000 });
  const files = [];
  for (const p of points) {
    await page.evaluate((v) => { const j = document.querySelector('.journey'); scrollTo({ top: v * (j.offsetHeight - innerHeight), behavior: 'instant' }); }, p);
    await page.waitForTimeout(1300);
    const f = `${OUT}/${size}-${String(p).replace('.', '_')}.png`;
    await page.screenshot({ path: f }); files.push(f);
  }
  const tw = phone ? 390 : 900, th = Math.round((h * tw) / w), cols = phone ? 6 : 2;
  await sharp({ create: { width: cols * (tw + 8), height: Math.ceil(files.length / cols) * (th + 8), channels: 3, background: '#e33' } }).composite(await Promise.all(files.map(async (f, i) => ({ input: await sharp(f).resize(tw).toBuffer(), left: (i % cols) * (tw + 8), top: Math.floor(i / cols) * (th + 8) })))).png().toFile(`${OUT}/sheet-${size}.png`);
  await page.close();
}
await b.close();
