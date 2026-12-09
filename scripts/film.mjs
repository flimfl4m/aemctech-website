// node scripts/film.mjs <name> <path> <WxH> <step;step;…>: plays a visit in Chromium and lays the frames out on sheets, to judge motion by eye. Needs the preview.
// Steps: wait:ms  wheel:px[,tick,ms] (real wheel events)  swipe:px (touch)  jump:px  to:selector[,offset]  hover:selector  click:selector  move:x,y  key:Name  drag:selector,dx  mark:text  film (start)  cut (stop)
// Options by environment: FPS (frames kept a second, 10), COLS (6), TW (tile width), OUT, REDUCE=1, BASE.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = process.env.OUT ?? `${ROOT}/qa/film`, BASE = process.env.BASE ?? 'http://127.0.0.1:4540';
const [name, url, size = '1366x768', script = 'film;wait:1500'] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number), phone = W < 768, fps = +(process.env.FPS ?? 10);
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: phone, hasTouch: phone, reducedMotion: process.env.REDUCE ? 'reduce' : 'no-preference' });
const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), frames = [], problems = [];
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|fallback to software/.test(m.text())) problems.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => problems.push(String(e).slice(0, 300)));
let on = false, mark = '';
cdp.on('Page.screencastFrame', async (f) => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); if (on) frames.push({ t: f.metadata.timestamp * 1000, data: f.data, y: Math.round(f.metadata.scrollOffsetY), mark }); });
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
if (script.startsWith('film;')) on = true;
await page.goto(BASE + url, { waitUntil: on ? 'commit' : 'load' });
if (!on) await page.waitForSelector('html[data-app=live]');
for (const s of script.split(';').map((x) => x.trim()).filter(Boolean)) {
  const i = s.indexOf(':'), k = i < 0 ? s : s.slice(0, i), v = i < 0 ? '' : s.slice(i + 1), n = v.split(',');
  if (k === 'film') on = true;
  else if (k === 'cut') on = false;
  else if (k === 'mark') mark = v;
  else if (k === 'wait') await page.waitForTimeout(+v);
  else if (k === 'wheel') { const tick = +(n[1] ?? 100), ms = +(n[2] ?? 60); for (let d = 0; d < Math.abs(+n[0]); d += tick) { await page.mouse.wheel(0, Math.sign(+n[0]) * tick); await page.waitForTimeout(ms); } }
  else if (k === 'swipe') { // a finger: raw touch events, 24 px a frame, then whatever the browser's own momentum does
    const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: W * 0.5, y }] });
    for (let left = Math.abs(+v); left > 0; left -= H * 0.5) { const d = Math.min(left, H * 0.5), down = +v > 0; let y = down ? H * 0.75 : H * 0.25; await touch('touchStart', y); for (let m = 0; m < d; m += 24) { y += down ? -24 : 24; await touch('touchMove', y); await page.waitForTimeout(16); } await touch('touchEnd', y); await page.waitForTimeout(120); }
  }
  else if (k === 'jump') await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), +v);
  else if (k === 'to') { const m = /^(.*?)(?:,(-?\d+))?$/.exec(v); await page.evaluate(([q, o]) => { const e = document.querySelector(q); scrollTo({ top: e.getBoundingClientRect().top + scrollY - o, behavior: 'instant' }); }, [m[1], +(m[2] ?? 120)]); }
  else if (k === 'hover') await page.locator(v).first().hover();
  else if (k === 'click') await page.locator(v).first().click();
  else if (k === 'move') await page.mouse.move(+n[0], +n[1], { steps: 12 });
  else if (k === 'key') await page.keyboard.press(v);
  else if (k === 'drag') { const q = n.slice(0, -1).join(','), r = await page.locator(q).first().boundingBox(); await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down(); await page.mouse.move(r.x + r.width / 2 + +n.at(-1), r.y + r.height / 2, { steps: 24 }); await page.mouse.up(); }
  else throw new Error(`unknown step ${k}`);
}
on = false;
await b.close();
const t0 = frames[0]?.t ?? 0, keep = [];
for (const f of frames) if (!keep.length || f.t - keep.at(-1).t >= 1000 / fps - 4) keep.push(f);
const tw = +(process.env.TW ?? (phone ? 220 : 420)), th = Math.round((H * tw) / W), cols = +(process.env.COLS ?? (phone ? 10 : 6)), rows = phone ? 3 : 6, per = cols * rows, gaps = frames.slice(1).map((f, i) => f.t - frames[i].t);
for (let p = 0; p * per < keep.length; p++) {
  const part = keep.slice(p * per, (p + 1) * per);
  const tiles = await Promise.all(part.map(async (f, i) => ({ left: (i % cols) * (tw + 6), top: Math.floor(i / cols) * (th + 22), input: await sharp(Buffer.from(f.data, 'base64')).resize(tw, th, { fit: 'fill' }).extend({ top: 16, background: '#111' }).composite([{ input: Buffer.from(`<svg width="${tw}" height="16"><text x="4" y="12" font-family="monospace" font-size="11" fill="#fff">${Math.round(f.t - t0)} ms  y ${f.y}  ${f.mark.replace(/[<&]/g, '')}</text></svg>`), top: 0, left: 0 }]).png().toBuffer() })));
  await sharp({ create: { width: cols * (tw + 6), height: Math.ceil(part.length / cols) * (th + 22), channels: 3, background: '#c22' } }).composite(tiles).jpeg({ quality: 82 }).toFile(`${OUT}/${name}-${p + 1}.jpg`);
}
console.log(`${OUT}/${name}-1..${Math.ceil(keep.length / per)}.jpg  ${frames.length} frames, ${keep.length} kept, longest gap ${Math.round(Math.max(0, ...gaps))} ms`);
for (const p of new Set(problems)) console.log(`PROBLEM ${p}`);
