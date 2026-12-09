// The technology pages and every drawing: Engineering, Markets, About, the three notes, and "How it's built" on product pages.
import { expect, open, test } from './base';
import type { Locator, Page } from '@playwright/test';

const ERG = '/product/erg1045-the-ultimate-thermal-isp-and-ai-processor/', PAGES = ['/engineering/', '/markets/', '/about-us/', '/oled-displays/', '/flcos-displays/', '/next-level-media-processors/'], NOTES = PAGES.slice(3);
/** The item's top at this part of the screen's height. */
const at = (l: Locator, part: number) => l.evaluate((e, part) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * part, behavior: 'instant' }), part);
const below = (l: Locator, screens: number) => l.evaluate((e, s) => scrollTo({ top: Math.max(0, e.getBoundingClientRect().top + scrollY - innerHeight * s), behavior: 'instant' }), screens);
const k = (l: Locator) => l.getAttribute('data-k').then(Number);
/** A real finger: down, 12 px at a time, up. */
async function swipe(page: Page, x: number, y: number, by: number) {
  const c = await page.context().newCDPSession(page), send = (type: 'touchStart' | 'touchMove' | 'touchEnd', y = 0) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await send('touchStart', y); for (let d = 12; d <= Math.abs(by); d += 12) { await send('touchMove', y - Math.sign(by) * d); await page.waitForTimeout(16); } await send('touchEnd');
}

test('the point at 45% of the screen is the one in focus, and the drawing shows it', async ({ page }) => {
  test.slow();
  for (const p of [...NOTES, '/engineering/']) {
    await open(page, p);
    const duos = page.locator('.duo'), seen = new Set<string | null>();
    for (let d = 0; d < (await duos.count()); d++) {
      const points = duos.nth(d).locator('.pts li'), n = await points.count(); expect(n, p).toBeGreaterThan(5);
      for (let i = 0; i < n; i++) {
        await at(points.nth(i), 0.4);
        await expect(points.nth(i), `${p} ${d} point ${i}`).toHaveClass(/is-now/); await expect(duos.nth(d).locator('.pts .is-now')).toHaveCount(1);
        seen.add(await duos.nth(d).evaluate((e) => e.querySelector('.sch--step')?.getAttribute('data-step') ?? null));
      }
    }
    if (p !== '/engineering/') expect(seen.size, p).toBeGreaterThan(5);
  }
});

test('the drawing stays on screen, under the header when that is there, while its points are read', async ({ page }) => {
  for (const p of [...NOTES, '/engineering/', '/about-us/']) {
    await open(page, p);
    const li = page.locator('.duo').first().locator('li'), n = await page.locator('.duo').first().locator(':is(.pts, .say) > li').count(), stage = page.locator('.duo__stage').first();
    await at(li.nth(0), 0.4);
    for (let i = 0; i < n; i += 2) { await at(page.locator('.duo').first().locator(':is(.pts, .say) > li').nth(i), 0.42); await page.waitForTimeout(60); const b = (await stage.boundingBox())!; expect(b.y + b.height / 2, `${p} ${i}`).toBeGreaterThan(40); expect(b.y + b.height / 2, `${p} ${i}`).toBeLessThan(page.viewportSize()!.height); }
    // A little way back up: the header comes in, and does not cover the drawing.
    await page.evaluate(() => scrollBy({ top: -160, behavior: 'instant' })); await page.waitForTimeout(700);
    if ((page.viewportSize()?.width ?? 0) < 1024) expect(await page.evaluate(() => { const h = document.querySelector('.head')!, a = document.querySelector('.duo__stage')!.getBoundingClientRect(); return h.hasAttribute('data-away') || a.top >= h.getBoundingClientRect().bottom - 1; }), p).toBe(true);
  }
});

test('a mouse at rest on a drawing never holds it @desktop', async ({ page }) => {
  for (const p of NOTES) {
    await open(page, p);
    const points = page.locator('.pts li'), sch = page.locator('.sch--step'); await at(points.nth(0), 0.4); await page.waitForTimeout(300);
    const b = (await sch.boundingBox())!; await page.mouse.move(b.x + b.width * 0.45, b.y + b.height * 0.5, { steps: 4 });
    for (let i = 1; i < 6; i++) {
      await page.mouse.wheel(0, 40); await at(points.nth(i), 0.4); await page.waitForTimeout(250);
      await expect(points.nth(i)).toHaveClass(/is-now/); await expect(sch, `${p} ${i}`).not.toHaveClass(/has-on/);
    }
  }
});

test('a finger that scrolls over a drawing lights nothing', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone');
  for (const p of [ERG, '/product/640-mini/', '/product/truvision-640-pro/', '/oled-displays/']) {
    await open(page, p); const s = page.locator('.sch').first(); await at(s, 0.2); await page.waitForTimeout(1600);
    await s.evaluate((e) => { const n = ((window as any).lit = [] as string[]); new MutationObserver(() => { if (e.matches('.has-on') || e.querySelector('.sch__labels .is-on')) n.push(e.className); }).observe(e, { subtree: true, attributes: true, attributeFilter: ['class'] }); });
    for (let i = 0; i < 3; i++) { await swipe(page, 200, 520, 160); await page.waitForTimeout(200); }
    expect(await page.evaluate(() => (window as any).lit), p).toEqual([]);
  }
});

test('a drawing is closed before it comes into view and open while it is still there', async ({ page }) => {
  test.slow();
  for (const p of ['/product/truvision-640-pro/', '/product/640-mini/', '/product/fhd120/', '/product/quad-vga-flcd-module/']) {
    await open(page, p);
    const s = page.locator('.sch--full').first();
    await below(s, 1.3); await page.waitForTimeout(250); expect(await k(s), p).toBe(0);
    // At a normal scroll speed, about 800 px a second.
    const states = await s.evaluate(async (e) => { const out: [number, number, number][] = []; for (let i = 0; i < 400; i++) { const r = e.getBoundingClientRect(); out.push([r.top / innerHeight, r.bottom / innerHeight, +(e as HTMLElement).dataset.k!]); if (r.top < 0) break; scrollBy({ top: 13, behavior: 'instant' }); await new Promise((f) => setTimeout(f, 16)); } return out; });
    expect(states.filter(([top, , v]) => top >= 1 && v > 0), `${p} moved out of sight`).toEqual([]);
    for (let i = 1; i < states.length; i++) expect(states[i][2], `${p} went back`).toBeGreaterThanOrEqual(states[i - 1][2]);
    expect(states.at(-1)![2], `${p} open by the time its top leaves`).toBeGreaterThan(0.97);
  }
});

test('a drawing on screen at the first look does not move @desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 1600 }); await open(page, '/product/truvision-640-pro/');
  const s = page.locator('.sch--full').first(); expect((await s.boundingBox())!.y).toBeLessThan(1600);
  await page.mouse.move(300, 300); await page.mouse.move(380, 340); await page.waitForTimeout(500); expect(await k(s)).toBe(1);
});

test('play, pause and replay; a name lights its part', async ({ page }) => {
  await open(page, '/product/640-mini/');
  const s = page.locator('.sch--full').first(), b = s.locator('.sch__play'); await at(s, 0.1); await expect(s).toHaveAttribute('data-k', '1.00', { timeout: 8000 });
  await expect(b).toHaveAccessibleName(/^Replay/); await b.click(); await expect(b).toHaveAccessibleName(/^Pause/);
  await expect.poll(() => k(s)).toBeLessThan(0.5); await b.click(); const held = await k(s); await page.waitForTimeout(400); expect(await k(s)).toBe(held);
  await expect(b).toHaveAccessibleName(/^Play/); await b.click(); await expect(s).toHaveAttribute('data-k', '1.00', { timeout: 8000 });
  const name = s.locator('.sch__labels button').nth(1), part = s.locator('.sch__stage svg [data-part="2"]').first();
  await name.click(); await expect(s).toHaveClass(/has-on/); await expect(part).toHaveClass(/is-on/);
});

test('the light turns exactly on the mirrors, open and closed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, '/product/quad-vga-flcd-module/');
  const s = page.locator('.sch--full').first(), slider = s.getByRole('slider'); await s.scrollIntoViewIfNeeded();
  const meet = () => s.evaluate((e) => [...e.querySelectorAll('.rays > g')].map((g) => { const first = (c: string) => g.querySelector(c)!.getAttribute('d')!.match(/-?[\d.]+/g)!.slice(0, 4).map(Number); return [first('.ray.in'), first('.ray.out')]; }));
  for (const key of ['End', 'Home']) { await slider.focus(); await page.keyboard.press(key); const rays = await meet(); expect(rays.length).toBe(3); for (const [a, b] of rays) expect(a).toEqual(b);
    // ... and that line lies on the silicon.
    expect(await s.evaluate((e) => { const m = e.querySelector('.mir')!.getBoundingClientRect(); return [...e.querySelectorAll('.foot')].every((f) => { const r = f.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return x > m.left && x < m.right && y > m.top && y < m.bottom; }); })).toBe(true); }
  const look = () => s.locator('.ray.out').first().evaluate((e) => getComputedStyle(e).opacity); const off = await look(); await s.locator('.sch__bar').getByRole('button', { name: /^Voltage/ }).click(); await page.waitForTimeout(900); expect(await look()).not.toBe(off);
});

test('the processor’s diagram is there from the first moment, with its explanation beside it', async ({ page }) => {
  await open(page, ERG); const s = page.locator('.sch--soc').first(); await at(s, 0.95);
  for (const t of ['CPU Subsystem', 'AI Subsystem', 'NOC BUS (AMBA3.0/AMBA4.0)', 'Peripheral']) await expect(s.locator('.soc, .soc-mini').getByText(t, { exact: true }).first()).toHaveCSS('opacity', '1');
  await expect(s.locator('.sch__play')).toHaveCount(0); await at(s, 0.1);
  if ((page.viewportSize()?.width ?? 0) >= 1024) { const b = s.locator('.sch__labels button').nth(1); await b.hover(); await page.mouse.move(...(await b.boundingBox().then((r) => [r!.x + 30, r!.y + 12] as const))); await expect(s.locator('.soc .is-on').first()).toBeVisible(); }
});

test('the block diagram fills its width at every size, and the finder keeps its caption', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height] of [[360, 640], [768, 1024], [1024, 768], [1366, 768]]) {
    await page.setViewportSize({ width, height });
    for (const p of ['/next-level-media-processors/', ERG]) { await open(page, p); expect(await page.evaluate(() => [...document.querySelectorAll('.soc')].filter((s) => s.getClientRects().length).map((s) => { const b = s.getBoundingClientRect(), k = [...s.querySelectorAll('.soc__b, .soc__bus')].map((e) => e.getBoundingClientRect()); /* every line of blocks ends at the right edge */ return k.filter((r) => Math.abs(r.right - b.right) > 2 && !k.some((q) => q.left >= r.right && q.top < r.bottom && q.bottom > r.top)).length; })), `${p} ${width}`).toEqual([0]); }
  }
  await page.setViewportSize({ width: 360, height: 640 }); await open(page, '/engineering/'); const f = page.locator('.scene__heat').first(); await at(page.locator('#imaging-device-engineering .pts li').last(), 0.4);
  await expect(f).toBeVisible({ timeout: 8000 }); await expect.poll(() => f.evaluate((e) => { const a = e.getBoundingClientRect(), b = e.firstElementChild!.getBoundingClientRect(); return b.left >= a.left && b.right <= a.right && b.top >= a.top; })).toBe(true);
});

test('words on drawings: at least 14 px, never on each other, never off the screen', async ({ page }, info) => {
  test.slow();
  const sizes = info.project.name === 'phone' ? [[360, 640], [390, 844], [768, 1024]] : [[1024, 768], [1366, 768], [1920, 1080]];
  await page.emulateMedia({ reducedMotion: 'reduce' }); const all: string[] = [];
  for (const [width, height] of sizes) for (const p of [...PAGES, '/product/640-mini/', '/product/truvision-640-pro/', '/product/fhd120/', '/product/quad-vga-flcd-module/']) {
    await page.setViewportSize({ width, height }); await open(page, p);
    const stops = Math.max(1, await page.locator('.pts li').count());
    for (let i = 0; i < stops; i++) {
      if (stops > 1) { await at(page.locator('.pts li').nth(i), 0.4); await page.waitForTimeout(50); }
      const bad = await page.evaluate(() => {
        const shown = (e: Element) => { for (let q: Element | null = e; q; q = q.parentElement) { const s = getComputedStyle(q); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.1) return false; } return true; };
        const out: string[] = [];
        for (const a of document.querySelectorAll('.sch__stage, .art')) {
          const t = [...a.querySelectorAll('.marks i, .tag-l, .craft__n span, .field__do li')].filter((e) => e.textContent!.trim() && shown(e)).map((e) => ({ s: e.textContent!.trim(), z: parseFloat(getComputedStyle(e).fontSize), r: e.getBoundingClientRect() })).filter((x) => x.r.width);
          for (const x of t) { if (x.z < 14) out.push(`${x.s} is ${x.z}px`); if (x.r.left < 0 || x.r.right > document.documentElement.clientWidth) out.push(`${x.s} leaves the screen`); }
          for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { const a = t[i].r, b = t[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 2 && b.top < a.bottom - 2) out.push(`${t[i].s} on ${t[j].s}`); }
        }
        for (const f of document.querySelectorAll('.sch--full')) { const bar = f.querySelector('.sch__bar')?.getBoundingClientRect().top ?? 1e9; for (const e of f.querySelectorAll('.sch__sheet > svg [data-part], .marks i')) if (e.getBoundingClientRect().bottom > bar + 1) out.push(`part ${e.getAttribute('data-part')} reaches the buttons`); }
        if (document.documentElement.scrollWidth > document.documentElement.clientWidth) out.push(`page is ${document.documentElement.scrollWidth} wide`);
        return out;
      });
      all.push(...bad.map((b) => `${p} ${width}x${height} point ${i}: ${b}`));
    }
  }
  expect(all).toEqual([]);
});

test('Markets: drawn once, then the signals run; still under reduced motion', async ({ page }) => {
  const runs = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && (a as CSSAnimation).animationName && (a.effect as KeyframeEffect).target?.closest('.art')).length);
  await open(page, '/markets/');
  for (const m of ['.market--bus', '.market--xray', '.market--field']) { const t = page.locator(m); if (!(await t.count())) continue; await at(t, 0.1); await expect(t.locator('.art').first()).toHaveAttribute('data-live', 'on'); await expect.poll(runs).toBeGreaterThan(0); }
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, '/markets/'); await at(page.locator('.market').nth(1), 0.1); await page.waitForTimeout(400); expect(await runs()).toBe(0);
});

test('About: the core comes together as the statements are read, all in full ink', async ({ page }) => {
  await open(page, '/about-us/'); const li = page.locator('.say li'), scene = page.locator('.scene');
  const ink = await li.evaluateAll((es) => es.map((e) => [getComputedStyle(e).color, getComputedStyle(e).opacity].join())); expect(new Set(ink)).toEqual(new Set(['rgb(10, 24, 48),1']));
  await at(li.first(), 0.6); await expect(scene).toHaveAttribute('data-live', '', { timeout: 15_000 });
  const looks = new Set<string>(); for (let i = 0; i < (await li.count()); i++) { await at(li.nth(i), 0.4); await page.waitForTimeout(1300); looks.add(await scene.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL('image/jpeg', 0.5))); }
  expect(looks.size).toBe(await li.count());
});

test('nothing shifts on the way down', async ({ page }) => {
  test.slow();
  for (const p of PAGES) {
    await page.addInitScript(() => { (window as any).cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries() as any[]) if (!e.hadRecentInput) (window as any).cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    await open(page, p); await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 180) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 30)); } });
    expect(await page.evaluate(() => (window as any).cls), p).toBeLessThan(0.02);
  }
});

test('without JavaScript the drawings are finished and every point reads in full', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false }), page = await ctx.newPage();
  for (const p of PAGES) { await page.goto(p); for (const a of await page.locator('.duo__stage').all()) await expect(a, p).toBeVisible(); for (const l of await page.locator('.pts li, .say li').all()) await expect(l, p).toBeVisible(); }
  await ctx.close();
});

test('the viewfinder opens where it rests and never lies over the words @desktop', async ({ page }) => {
  // The smaller size first: a page at 1024 after one at 1366 would take the larger picture from the cache and leave its own preload unused.
  for (const width of [1024, 1366]) {
    await page.setViewportSize({ width, height: 768 }); await open(page, '/engineering/');
    const sec = page.locator('#imaging-device-engineering'), pts = sec.locator('.pts li');
    await at(pts.nth(5), 0.4); await expect(sec.locator('.scene')).toHaveAttribute('data-live', '', { timeout: 15_000 }); await page.waitForTimeout(1300);
    await at(pts.nth(6), 0.4);
    // Every frame of the way in: how far its right edge is from the words (below 0: clear of them), and where its middle is.
    const seen = await sec.evaluate(async (s) => { const f = s.querySelector<HTMLElement>('.scene__heat')!, words = s.querySelector('.duo__text')!.getBoundingClientRect().left, out: [number, number][] = []; for (let i = 0; i < 80; i++) { await new Promise(requestAnimationFrame); if (!f.hidden) { const r = f.getBoundingClientRect(); out.push([r.right - words, r.left + r.width / 2]); } } return out; });
    expect(seen.length, `${width}`).toBeGreaterThan(0);
    expect(Math.max(...seen.map(([d]) => d)), `${width}`).toBeLessThan(0);
    expect(Math.max(...seen.map(([, x]) => x)) - Math.min(...seen.map(([, x]) => x)), `${width}`).toBeLessThan(3);
  }
});

test('a name in the list lights its part on the thermal core as well @desktop', async ({ page }) => {
  await open(page, '/product/truvision-640/');
  const s = page.locator('.sch--full').first(), names = s.locator('.sch__labels button'); await at(s, 0.1); await expect(s).toHaveAttribute('data-k', '1.00', { timeout: 8000 });
  const n = await names.count(); expect(n).toBeGreaterThan(3);
  for (let i = 0; i < n; i++) { const b = (await names.nth(i).boundingBox())!; await page.mouse.move(b.x + 24, b.y + b.height / 2, { steps: 3 }); await expect(s, `name ${i + 1}`).toHaveClass(/has-on/); await expect(names.nth(i)).toHaveAttribute('aria-pressed', 'true'); }
});

test('on a small connected drawing the protocol names keep clear of the cloud and the phone', async ({ page }) => {
  for (const [width, height] of [[360, 640], [390, 844], [768, 1024], [1024, 768]]) {
    await page.setViewportSize({ width, height }); await open(page, '/engineering/');
    const sec = page.locator('#connected-device-engineering'); await at(sec.locator('.pts li').nth(2), 0.4); await page.waitForTimeout(900);
    const bad = await sec.locator('.art--connected').evaluate((a) => {
      const box = (e: Element) => e.getBoundingClientRect(), tag = (t: string) => box([...a.querySelectorAll('.tag-l')].find((e) => e.textContent === t)!), cloud = box(a.querySelector('.cloud')!), phone = box(a.querySelector('.phone')!), mqtt = tag('MQTT'), http = tag('HTTP'), out: string[] = [];
      if (mqtt.top < cloud.bottom + 4) out.push(`MQTT ${Math.round(cloud.bottom - mqtt.top)}px into the cloud`);
      if (http.right > phone.left && http.top < phone.bottom) out.push('HTTP on the phone');
      return out;
    });
    expect(bad, `${width}x${height}`).toEqual([]);
  }
});

test('the product rail under a note is as tall as its cards, and points to the catalogue without the script', async ({ page, browser }) => {
  for (const p of NOTES) {
    await open(page, p); const rail = page.locator('.note-rail'); await expect(rail).toHaveAttribute('aria-busy', 'false', { timeout: 10_000 });
    expect(await rail.evaluate((g) => Math.round(g.getBoundingClientRect().bottom - Math.max(...[...g.children].map((c) => c.getBoundingClientRect().bottom)))), p).toBeLessThanOrEqual(1);
    await expect(page.locator('.no-js-only').filter({ hasText: 'product catalogue' }), p).toBeHidden();
  }
  const ctx = await browser.newContext({ javaScriptEnabled: false }), bare = await ctx.newPage();
  for (const p of NOTES) { await bare.goto(p); await expect(bare.locator('.note-rail'), p).toBeHidden(); await expect(bare.getByRole('link', { name: 'product catalogue' }), p).toBeVisible(); }
  await ctx.close();
});

test('the Engineering opener on a phone: the boards large, under the words and above the links', async ({ page }) => {
  for (const [width, height] of [[360, 640], [375, 667], [390, 844]]) {
    await page.setViewportSize({ width, height }); await open(page, '/engineering/');
    const b = await page.evaluate(() => { const r = (q: string) => { const x = document.querySelector(q)!.getBoundingClientRect(); return { top: x.top, bottom: x.bottom, width: x.width }; }; return { pic: r('.eng-top__pic img'), lead: r('.eng-top .lead'), go: r('.eng-top__go') }; });
    expect(b.pic.width, `${width}`).toBeGreaterThanOrEqual(width * 0.79); expect(b.pic.top, `${width}`).toBeGreaterThanOrEqual(b.lead.bottom); expect(b.pic.bottom, `${width}`).toBeLessThanOrEqual(b.go.top);
  }
});

test('FLCOS: the voltage leader ends clear of the electrode, open and closed @desktop', async ({ page }) => {
  await open(page, '/flcos-displays/'); const points = page.locator('.pts li');
  for (let i = 0; i < (await points.count()); i++) {
    await at(points.nth(i), 0.4); await page.waitForTimeout(1300);
    const gap = await page.locator('.sch--step').evaluate((s) => { const c = s.querySelector('.cellv')!.getBoundingClientRect(), k = [...s.querySelectorAll('.marks i')].findIndex((e) => (e as HTMLElement).dataset.part === '4'), d = s.querySelectorAll('.marks svg circle')[k].getBoundingClientRect(); return Math.hypot(c.left + c.width / 2 - d.left - d.width / 2, c.top + c.height / 2 - d.top - d.height / 2) - c.width / 2 - d.width / 2; });
    expect(gap, `point ${i + 1}`).toBeGreaterThan(4);
  }
});

test('Software: the chip, the phone and the cloud hang on cables as strong as the connected device’s', async ({ page }) => {
  await open(page, '/engineering/'); const cable = page.locator('.art--soft .link-b').first(); await cable.scrollIntoViewIfNeeded();
  await expect(cable).toHaveCSS('stroke-width', '3px'); await expect(cable).toHaveCSS('opacity', '1');
});
