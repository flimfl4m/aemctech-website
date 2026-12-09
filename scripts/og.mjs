// npm run og: the two share pictures (home and default), 1200 x 630, from the rendered core. Run by hand after render:core; the output is committed.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..'), b64 = (f) => fs.readFileSync(`${ROOT}/${f}`).toString('base64'), core = (f) => `data:image/webp;base64,${b64(`src/assets/img/core/${f}.webp`)}`;
fs.mkdirSync(`${ROOT}/public/og`, { recursive: true });
const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1200, height: 630 } });
const css = `@font-face{font-family:D;src:url(data:font/woff2;base64,${b64('src/assets/fonts/archivo-118.woff2')});font-weight:600 800}@font-face{font-family:S;src:url(data:font/woff2;base64,${b64('src/assets/fonts/plex-sans-400.woff2')})}
body{margin:0;width:1200px;height:630px;background:radial-gradient(58% 70% at var(--at),#23407f 0,#122453 34%,#0a1633 62%,#060d20 100%);color:#fff;font-family:D;position:relative;overflow:hidden}body>*{position:absolute;margin:0}
.l{left:56px;top:48px;display:flex;gap:16px;align-items:center;font-weight:740;font-size:27px;letter-spacing:-.01em}.l img{width:40px;background:#fff;padding:6px;border-radius:9px}h1{left:53px;font-weight:740;letter-spacing:-.04em;line-height:.92}p{left:56px;bottom:46px;font:24px S;color:#c9d5f2}
.f{overflow:hidden;background:rgb(8 15 42/.72);box-shadow:0 0 0 1.5px #fff}.f img{position:absolute}small{position:absolute;left:10px;bottom:8px;font:15px S;color:#fff}`;
const W = 680, X = 504, Y = 40, F = { x: 826, y: 180, w: 324, h: 243 };
const art = {
  home: ['72% 46%', `<img src="${core('closed-1800')}" style="left:${X}px;top:${Y}px;width:${W}px"><div class="f" style="left:${F.x}px;top:${F.y}px;width:${F.w}px;height:${F.h}px"><img src="${core('closed-heat-1800')}" style="left:${X - F.x}px;top:${Y - F.y}px;width:${W}px"><small>Illustrative palette</small></div><h1 style="font-size:80px;bottom:104px">Build<br>Your<br>Tomorrow</h1>`],
  default: ['62% 62%', `<img src="${core('apart-2000')}" style="left:84px;top:218px;width:1010px"><style>p{left:auto!important;right:56px}</style><h1 style="font-size:52px;top:134px;line-height:1.02">Thermal cores, displays<br>and embedded engineering</h1>`],
};
for (const [name, [at, html]] of Object.entries(art)) {
  await page.setContent(`<style>${css}</style><body style="--at:${at}">${html}<div class="l"><img src="data:image/svg+xml;base64,${b64('public/icons/mark.svg')}">AEMC Technologies</div><p>Phoenix, Arizona</p>`);
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  await sharp(await page.screenshot()).jpeg({ quality: 86, mozjpeg: true }).toFile(`${ROOT}/public/og/${name}.jpg`);
}
await b.close();
