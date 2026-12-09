import { expect, open, test } from './base';
import type { Page } from '@playwright/test';

const NAMES = ['Inside the device', 'Imaging Device Engineering', 'Connected Device Engineering', 'Every layer is a discipline we engineer.', 'Mobile Application Design', 'Software Engineering & Smart Integration'];
const film = (page: Page) => page.locator('.film'), at = (page: Page, n: number) => expect(film(page)).toHaveAttribute('data-at', `${n}`);
const ready = (page: Page) => page.waitForSelector('.film[data-live]', { state: 'attached', timeout: 30_000 });
/** Scrolls to a share of the film. */
const roll = (page: Page, f: number) => page.evaluate((v) => { const j = document.querySelector<HTMLElement>('.journey')!; scrollTo({ top: v * (j.offsetHeight - innerHeight), behavior: 'instant' }); }, f);
/** The large texts of the stage that can be seen now. */
const shown = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.hero h1, .ch h2, .ch h3, .ch--layers')].filter((e) => { let o = 1; for (let x: HTMLElement | null = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity; return o > 0.02; }).map((e) => e.textContent!.trim()));

test('the marks lead to six chapters, and each shows one text', async ({ page }) => {
  test.slow();
  await open(page, '/'); await ready(page);
  const pics = new Set<string>();
  for (const [i, name] of NAMES.entries()) {
    await page.locator('.marks button').nth(i).evaluate((e: HTMLElement) => e.click());
    await at(page, i + 1); await page.waitForTimeout(1500);
    expect(await shown(page)).toEqual([name]);
    await expect(page.locator('.marks [aria-current]')).toHaveAttribute('aria-label', name);
    const off = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ch, .cap, .parts li, .opts li, .sweep[data-on]')].filter((e) => { let o = 1; for (let x: HTMLElement | null = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity; return o > 0.5; }).map((e) => ({ n: e.className || e.textContent, r: e.getBoundingClientRect() })).filter(({ r }) => r.width && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)).map((x) => x.n));
    expect(off, `off the screen in "${name}"`).toEqual([]);
    pics.add((await page.screenshot()).toString('base64'));
  }
  expect(pics.size).toBe(6);
});
test('no place to stop at shows half a text or none', async ({ page }) => {
  test.slow();
  await open(page, '/'); await ready(page);
  for (let i = 0; i <= 24; i++) { await roll(page, i / 24); await page.waitForTimeout(1100); expect(await shown(page), `at ${i} of 24`).toHaveLength(1); }
});
test('a page that stops between two shots gets a finished one', async ({ page }) => {
  test.slow();
  await open(page, '/'); await ready(page);
  const picture = () => page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>('.film__view')!, s = document.createElement('canvas'); s.width = 64; s.height = 48; const x = s.getContext('2d')!; x.drawImage(c, 0, 0, 64, 48); return [...x.getImageData(0, 0, 64, 48).data]; });
  const shots: number[][] = [], near = (a: number[]) => Math.min(...shots.map((b) => a.reduce((t, v, i) => t + Math.abs(v - b[i]), 0) / a.length));
  // Shares of the film at which a shot stands still: title, lens, shutter, detector, two boards, the phone.
  for (const f of await page.evaluate(() => innerWidth < 1024) ? [0.09, 0.2, 0.26, 0.37, 0.46, 0.51, 0.85] : [0.09, 0.2, 0.26, 0.37, 0.48, 0.555, 0.85]) { await roll(page, f); await page.waitForTimeout(1600); shots.push(await picture()); }
  // Small steps on purpose end inside the moves; the six parts are left out, where the viewfinder follows the page.
  for (const way of [1, -1]) for (let i = 0; i <= 10; i++) { const f = 0.14 + (way > 0 ? i : 10 - i) * 0.036; await roll(page, f); await page.waitForTimeout(1600); expect(near(await picture()), `stopped at ${f.toFixed(3)} on the way ${way > 0 ? 'down' : 'up'}`).toBeLessThan(0.6); }
});
test('the closed picture stands until the layers have come, wherever the page is by then', async ({ page }) => {
  await page.route(/\/(?:shell-far|shell-near|rear|board|detector|frame|lens)-1[.-]/, async (r) => { await new Promise((f) => setTimeout(f, 1500)); await r.continue(); });
  await open(page, '/'); await roll(page, 0.2);
  await expect(film(page)).not.toHaveAttribute('data-live', '');
  await expect(page.locator('.core__pic img')).toBeVisible(); await expect(page.locator('.core__pic img')).toBeInViewport({ ratio: 0.5 });
  await ready(page);
  await expect(page.locator('.film__view')).toHaveCSS('opacity', '1'); await expect(page.locator('.core__pic img')).toBeHidden();
});
test('a focused link brings its chapter @desktop', async ({ page }) => {
  await open(page, '/'); await ready(page);
  await page.getByRole('link', { name: 'More on mobile applications' }).focus(); await at(page, 5);
  await page.waitForTimeout(1200); await expect(page.getByRole('link', { name: 'More on mobile applications' })).toBeInViewport();
  await page.getByRole('link', { name: 'More on imaging devices' }).focus(); await at(page, 2);
});
test('a turned tablet and a resized window keep the chapter @desktop', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 }); await open(page, '/'); await ready(page);
  for (const i of [3, 5]) {
    await page.setViewportSize({ width: 768, height: 1024 }); await page.locator('.marks button').nth(i - 1).evaluate((e: HTMLElement) => e.click()); await at(page, i); await page.waitForTimeout(1300);
    for (const [width, height] of [[1024, 768], [1366, 768], [390, 844], [768, 1024]]) { await page.setViewportSize({ width, height }); await page.waitForTimeout(350); await at(page, i); }
  }
});
test('a reload in the middle comes back to the same chapter', async ({ page }) => {
  await open(page, '/'); await ready(page); await roll(page, 0.45); await page.waitForTimeout(900);
  const was = await film(page).getAttribute('data-at'); await page.reload(); await ready(page);
  await at(page, +was!); await expect.poll(() => shown(page).then((x) => x.length)).toBe(1);
});
test('nothing shifts from top to bottom', async ({ page }) => {
  test.slow();
  await page.addInitScript(() => { (window as any).cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries() as any[]) if (!e.hadRecentInput) (window as any).cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
  await open(page, '/'); await ready(page);
  for (let y = 0, end = await page.evaluate(() => document.documentElement.scrollHeight); y < end; y += 400) { await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y); await page.waitForTimeout(70); }
  expect(await page.evaluate(() => (window as any).cls)).toBeLessThan(0.02);
});
test('reduced motion: a still page, no canvas, no layers', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const asked: string[] = []; page.on('request', (r) => { if (/\/(?:view|stage)-[^/]*\.js/.test(r.url())) asked.push(r.url()); });
  await open(page, '/'); await page.evaluate(() => scrollTo(0, 300)); await page.waitForTimeout(1500);
  expect(asked).toEqual([]); await expect(page.locator('.film__view')).toBeHidden();
  await expect(page.locator('.apart img')).toBeVisible();
  for (const n of NAMES) await expect(page.locator('.journey').getByText(n, { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
});
test('a market shows its drawing @desktop', async ({ page }) => {
  await open(page, '/');
  for (const n of ['Medical Imaging', 'Outdoor and Hunting', 'Automotive and Marine']) { await page.locator('.mk').getByRole('link', { name: n }).hover(); await expect(page.locator('.mk__i[data-now]')).toHaveCount(1); await expect(page.locator('.mk__i[data-now] h3')).toHaveText(n); await expect(page.locator('.mk__i[data-now] .mk__art')).toHaveCSS('opacity', '1'); await expect(page.locator('.mk__i:not([data-now]) .mk__art').first()).toBeHidden(); }
});
test('no news leaves a link', async ({ page }) => {
  await page.route('**/api/news.php', (r) => r.fulfill({ json: { latest: [], count: 0, listHtml: '' } }));
  await open(page, '/'); await expect(page.locator('main').getByRole('link', { name: 'news page' })).toBeVisible();
});
test('late CSS never shows the hidden chapters', async ({ page }) => {
  await page.route(/\.css/, async (r) => { await new Promise((f) => setTimeout(f, 250)); await r.continue(); });
  // Styling the page before its CSS has come is what some browsers do by themselves; it would start every fade from full strength.
  await page.addInitScript(() => {
    const w = window as any, styled = () => [...document.styleSheets].some((s) => s.href); w.most = 0;
    const early = setInterval(() => { if (styled()) clearInterval(early); else if (document.querySelector('.foot')) void document.body.offsetHeight; }, 10);
    const look = () => { if (document.body && styled()) w.most = Math.max(w.most, [...document.querySelectorAll('.film .ch, .film .cap, .film .parts')].filter((e) => +getComputedStyle(e).opacity > 0.02).length); requestAnimationFrame(look); }; requestAnimationFrame(look);
  });
  await open(page, '/'); await page.waitForTimeout(400);
  expect(await page.evaluate(() => (window as any).most)).toBe(0);
});

// ---------------------------------------------------------------- found in review
test('the heat picture is captioned from its first frame', async ({ page }) => {
  await page.goto('/');
  const note = page.locator('.film__finder > span');
  expect(await note.evaluate((e) => [e.getAnimations().length, getComputedStyle(e).opacity])).toEqual([0, '1']);
});
test('an upright tablet gets the upright stage @desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 1366 }); await open(page, '/'); await ready(page);
  const hero = await page.evaluate(() => document.querySelector('.hero h1')!.getBoundingClientRect().top / innerHeight);
  expect(hero, 'the words under the picture').toBeGreaterThan(0.4);
  await page.locator('.marks button').nth(5).evaluate((e: HTMLElement) => e.click()); await at(page, 6); await page.waitForTimeout(1500);
  const [cloud, phone] = await page.evaluate(() => ['.film .cloud', '.handsets .handset'].map((q) => { const r = document.querySelector(q)!.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, top: r.top, bottom: r.bottom }; }));
  expect(cloud.x, 'the cloud beside the phone, on the side of its link').toBeLessThan(phone.x);
  expect(cloud.y).toBeGreaterThan(phone.top); expect(cloud.y).toBeLessThan(phone.bottom);
});
test('Page Down and Page Up go from chapter to chapter @desktop', async ({ page }) => {
  test.slow();
  await open(page, '/'); await ready(page); await page.locator('body').click({ position: { x: 5, y: 400 } });
  for (let i = 1; i <= 6; i++) { await page.keyboard.press('PageDown'); await at(page, i); await page.waitForTimeout(1300); expect(await shown(page)).toEqual([NAMES[i - 1]]); }
  await page.keyboard.press('PageDown'); await page.waitForTimeout(1300); await expect(page.locator('.state .statement')).toBeInViewport();
  await page.keyboard.press('PageUp'); await page.waitForTimeout(1300); await at(page, 6); expect(await shown(page)).toEqual([NAMES[5]]);
  await page.keyboard.press('PageUp'); await at(page, 5);
});
test('Tab goes through the marks before the chapters, and the film keeps to the mark @desktop', async ({ page }) => {
  test.slow();
  await open(page, '/'); await ready(page); await page.getByRole('link', { name: 'Explore Products' }).first().focus();
  let was = 0;
  for (const [i, name] of NAMES.entries()) {
    await page.keyboard.press('Tab'); await expect(page.locator(':focus')).toHaveAttribute('aria-label', name);
    await at(page, i + 1); await page.waitForTimeout(1200); await at(page, i + 1);
    const y = await page.evaluate(() => scrollY); expect(y, `${name}: never back up the page`).toBeGreaterThanOrEqual(was); was = y;
  }
});
test('the header over the night stage reads at full contrast @desktop', async ({ page }) => {
  const { default: AxeBuilder } = await import('@axe-core/playwright');
  await open(page, '/'); await ready(page);
  const r = await new AxeBuilder({ page }).include('.head').withRules(['color-contrast']).analyze();
  expect(r.violations.flatMap((v) => v.nodes.map((n) => n.target.join(' ')))).toEqual([]);
});
test('a phone shows every chapter text whole', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 768, 'phones');
  await open(page, '/'); await ready(page);
  for (const [i, words] of [[2, 'They communicate, collect and analyze data'], [1, 'The goal: high-quality images']] as const) {
    await page.locator('.marks button').nth(i).evaluate((e: HTMLElement) => e.click()); await at(page, i + 1); await page.waitForTimeout(1500);
    const p = page.locator(`.ch[data-ch="${i + 1}"] p`).first();
    await expect(p).toContainText(words); await expect(p).toBeInViewport({ ratio: 1 });
  }
});
test('on a phone the header never covers the picture', async ({ page }) => {
  test.slow(); test.skip((page.viewportSize()?.width ?? 0) >= 768, 'phones');
  await open(page, '/'); await ready(page);
  const head = await page.evaluate(() => document.querySelector('.head')!.getBoundingClientRect().bottom);
  for (let i = 0; i < 6; i++) {
    await page.locator('.marks button').nth(i).evaluate((e: HTMLElement) => e.click()); await at(page, i + 1); await page.waitForTimeout(1600);
    const top = await page.evaluate(() => {
      const v = document.querySelector<HTMLCanvasElement>('.film__view')!, r = v.getBoundingClientRect(), c = Object.assign(document.createElement('canvas'), { width: v.width, height: v.height }), x2 = c.getContext('2d', { willReadFrequently: true })!;
      x2.drawImage(v, 0, 0); const d = x2.getImageData(0, 0, c.width, c.height).data;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 40) return r.top + (y * r.height) / c.height;
      return Infinity;
    });
    const pics = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.handsets .handset, .film .cloud')].filter((e) => +getComputedStyle(e).opacity > 0.5 && getComputedStyle(e).visibility !== 'hidden').map((e) => e.getBoundingClientRect().top));
    expect(Math.min(top, ...pics), `${NAMES[i]}`).toBeGreaterThanOrEqual(head);
  }
});
test('a phone on its side has its first screen whole, and tiles within it @desktop', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 }); await open(page, '/');
  for (const q of ['.hero h1', '.hero .btns', '.hero .figures']) await expect(page.locator(q)).toBeInViewport({ ratio: 1 });
  const [btns, figs] = await page.evaluate(() => ['.hero .btns .btn:last-child', '.hero .figures'].map((q) => document.querySelector(q)!.getBoundingClientRect().toJSON()));
  expect(btns.right, 'the buttons and the figures side by side').toBeLessThan(figs.left);
  expect(await page.evaluate(() => Math.max(...[...document.querySelectorAll('.supply .tile')].map((t) => t.getBoundingClientRect().height)))).toBeLessThanOrEqual(390);
});
