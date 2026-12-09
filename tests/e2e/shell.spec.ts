// The shell: where links land, what Back brings back, the reveal, the header, the dock, the forms.
import { expect, live, open, test } from './base';
import type { Page } from '@playwright/test';

const y = (page: Page) => page.evaluate(() => scrollY);
const still = async (page: Page) => { let a = -1; await expect.poll(async () => { const b = a; a = await y(page); return a === b; }, { intervals: [200] }).toBe(true); };
const go = (page: Page, href: string) => page.evaluate((h) => { const a = document.createElement('a'); a.href = h; document.querySelector('main')!.append(a); a.click(); a.remove(); }, href);
const topOf = (page: Page, sel: string) => page.evaluate((s) => document.querySelector(s)!.getBoundingClientRect().top, sel);
const jump = (page: Page, to: number) => page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), to);
const LINES = ['thermal-cores', 'thermal-scopes', 'media-processors', 'oled-displays', 'flcos-displays', 'components'];
const desktop = (page: Page) => page.viewportSize()!.width > 1100;

test('a product line lands on its place from any page and any depth', async ({ page }) => {
  test.slow();
  for (const from of ['/404/', '/contact-us/', '/engineering/']) for (const line of LINES) {
    await open(page, from); await jump(page, 99999);
    await go(page, `/products/#${line}`);
    await page.waitForURL(`**/products/#${line}`); await still(page);
    const place = await page.evaluate((l) => { const e = document.getElementById(l)!; return { top: e.getBoundingClientRect().top, want: parseFloat(getComputedStyle(e).scrollMarginTop), end: scrollY >= document.documentElement.scrollHeight - innerHeight - 1 }; }, line);
    if (!place.end) expect(Math.abs(place.top - place.want), `${from} to ${line}`).toBeLessThan(4);
  }
});
test('an address with a target opens on it', async ({ page }) => {
  await open(page, '/products/#oled-displays'); await still(page);
  expect(Math.abs((await topOf(page, '#oled-displays')) - (await page.evaluate(() => parseFloat(getComputedStyle(document.getElementById('oled-displays')!).scrollMarginTop))))).toBeLessThan(4);
  expect(await page.locator('.pub-line:visible').count()).toBeGreaterThan(5);
});
test('Back and Forward bring back the place and the filter', async ({ page }) => {
  await open(page, '/products/');
  await page.locator('.pub-chips a[data-filter="thermal-scopes"]').click();
  await expect(page.locator('.pub-line:visible')).toHaveCount(1);
  await jump(page, 500); await page.waitForTimeout(250);
  const was = await y(page);
  await page.locator('.pub-line:visible .pub-card a').first().evaluate((a: HTMLElement) => a.click());
  await page.waitForURL('**/product/**'); await expect.poll(() => y(page)).toBe(0);
  await jump(page, 700); await page.waitForTimeout(250);
  await page.goBack(); await page.waitForURL('**/products/**'); await still(page);
  expect(Math.abs((await y(page)) - was)).toBeLessThan(2);
  await expect(page.locator('.pub-line:visible')).toHaveCount(1);
  await page.goForward(); await page.waitForURL('**/product/**'); await still(page);
  expect(Math.abs((await y(page)) - 700)).toBeLessThan(2);
  await page.reload(); await live(page); await still(page);
  expect(Math.abs((await y(page)) - 700)).toBeLessThan(2);
});
test('Back to Home comes back to the place it left, also inside the film', async ({ page }) => {
  for (const at of desktop(page) ? [2000, 5200] : [6000]) {
    await page.goto('about:blank'); await open(page, '/'); await jump(page, at); await still(page); await page.waitForTimeout(700);
    // A link the visitor can see and press there.
    await page.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>('main a[href^="/"]')].find((e) => { const r = e.getBoundingClientRect(); return r.top > 80 && r.bottom < innerHeight - 20 && e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); })!.setAttribute('data-pick', ''));
    await page.locator('[data-pick]').click(); await page.waitForURL((u) => u.pathname !== '/'); await page.waitForTimeout(400);
    await page.goBack(); await page.waitForURL((u) => u.pathname === '/'); await still(page);
    expect(Math.abs((await y(page)) - at), `from ${at}`).toBeLessThan(2);
  }
});
test('Get A Quote goes to a form that is ready to type in', async ({ page }) => {
  await open(page, '/contact-us/');
  await go(page, '/contact-us/#quote'); await expect(page.getByLabel('Full Name')).toBeFocused();
  await still(page); expect(await page.getByLabel('Full Name').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top > 60 && r.bottom < innerHeight; })).toBe(true);
  await open(page, '/about-us/');
  await go(page, '/contact-us/#quote'); await page.waitForURL('**/contact-us/#quote'); await expect(page.getByLabel('Full Name')).toBeFocused();
});
test('the last of several quick clicks wins, and no other page shows', async ({ page }) => {
  await open(page, '/about-us/');
  await page.evaluate(() => { const seen = ((window as any).seen = [] as string[]); new MutationObserver(() => { const h = document.querySelector('main h1')?.textContent; if (h && seen.at(-1) !== h) seen.push(h); }).observe(document.body, { childList: true, subtree: true }); });
  for (const p of ['/engineering/', '/markets/', '/news/']) await go(page, p);
  await page.waitForURL('**/news/'); await page.waitForTimeout(700);
  expect((await page.evaluate(() => (window as any).seen as string[])).filter((t) => !/About|News/.test(t))).toEqual([]);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('main')!).opacity)).toBe('1');
});
test('cards rise after a page change from any depth, and none stays hidden', async ({ page }) => {
  await open(page, '/about-us/'); await jump(page, 99999);
  await go(page, '/products/'); await page.waitForURL('**/products/'); await page.waitForTimeout(500);
  expect(await page.evaluate(() => [...document.querySelectorAll('[data-low]')].filter((e) => e.getBoundingClientRect().top < innerHeight * 0.9).length)).toBe(0);
  expect(await page.locator('[data-low]').count()).toBeGreaterThan(5);
  await jump(page, 99999); await expect(page.locator('main [data-low]')).toHaveCount(0);
});
test('the keyboard never rings a card that is still faded @desktop', async ({ page }) => {
  await open(page, '/products/');
  for (let i = 0; i < 45; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => { let o = 1; for (let e: Element | null = document.activeElement; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; }), `tab ${i}`).toBe(1);
  }
});
test('the header keeps the cart’s place, hides on the way down and comes back', async ({ page }) => {
  await open(page, '/products/');
  const at = () => page.evaluate(() => [...document.querySelectorAll('.head__logo, .nav a, .burger')].map((e) => Math.round(e.getBoundingClientRect().left)).join());
  const before = await at();
  await page.evaluate(() => localStorage.setItem('aemc-cart', '{"v":1,"items":{"640-mini":2}}')); await page.reload(); await live(page);
  await expect(page.locator('.cart-btn')).toBeVisible(); expect(await at()).toBe(before);
  await jump(page, 900); await expect(page.locator('.head')).toHaveAttribute('data-away', '');
  await jump(page, 700); await expect(page.locator('.head')).not.toHaveAttribute('data-away');
  await jump(page, 99999); await jump(page, 99000); await page.waitForTimeout(100); await page.evaluate(() => scrollBy(0, -20)); await expect(page.locator('.head')).toHaveAttribute('data-ground', 'night');
});
test('the Products panel opens on a resting mouse and closes when it leaves @desktop', async ({ page }) => {
  await open(page, '/');
  const b = page.getByRole('button', { name: 'Product lines' });
  await page.locator('.nav__p > a').hover(); await expect(b).toHaveAttribute('aria-expanded', 'true');
  await page.locator('.panel__lines a').nth(3).hover(); await page.waitForTimeout(350); await expect(b).toHaveAttribute('aria-expanded', 'true');
  await page.mouse.move(200, 650); await expect(b).toHaveAttribute('aria-expanded', 'false');
  await b.click(); await expect(b).toHaveAttribute('aria-expanded', 'true'); await page.waitForTimeout(700); await b.click(); await expect(b).toHaveAttribute('aria-expanded', 'false');
});
test('errors go as soon as a field is right, and nothing moves', async ({ page }) => {
  await open(page, '/contact-us/');
  const f = page.getByRole('form', { name: 'Contact form' }), tall = () => f.evaluate((e) => (e as HTMLElement).offsetHeight), h = await tall();
  await f.getByRole('button', { name: 'Send' }).click();
  await expect(f.getByRole('status')).toHaveText('Check 5 fields'); expect(await tall()).toBe(h);
  await f.getByLabel('Full Name').pressSequentially('Sam'); await expect(f.getByText('Enter your name.')).toHaveCount(0); await expect(f.getByRole('status')).toHaveText('Check 4 fields');
  await f.getByLabel('Email', { exact: true }).fill('person'); await expect(f.getByText('Use a form like name@company.com.')).toBeVisible();
  await f.getByLabel('Email', { exact: true }).fill('person@example.com'); await f.getByLabel('Question Type').selectOption('other'); await f.getByLabel('Message').fill('Hello there, a test.'); await expect(f.getByRole('status')).toHaveText('Check 1 field');
  await f.getByRole('checkbox').check(); await expect(f.getByRole('status')).toHaveText('');
  await page.route('**/api/enquiry.php', (r) => r.fulfill({ json: { ok: true } }));
  const page0 = await page.evaluate(() => document.documentElement.scrollHeight), y0 = await y(page);
  await f.getByRole('button', { name: 'Send' }).click(); const done = page.getByText('Thank you. Your message is with us.'); await expect(done).toBeVisible(); await page.waitForTimeout(1500);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(page0);
  expect(Math.abs((await y(page)) - y0)).toBeLessThan(900); await expect(done).toBeInViewport();
});
const fill = async (page: Page) => {
  const f = page.getByRole('form', { name: /Request a quote/ });
  await f.getByLabel('Full Name').fill('Sam Example'); await f.getByLabel('Email', { exact: true }).fill('sam@example.com'); await f.getByLabel('Message').fill('A test message, please ignore.'); await f.getByRole('checkbox').check();
  const send = f.getByRole('button', { name: 'Send' }); await send.scrollIntoViewIfNeeded(); await page.evaluate(() => scrollBy(0, 100));
  return { f, send };
};
test('a sent form moves no layout and leaves no empty card on the screen', async ({ page }) => {
  await open(page, '/product/640-mini/');
  await page.route('**/api/enquiry.php', (r) => r.fulfill({ json: { ok: true } }));
  const { send } = await fill(page), h = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.evaluate(() => { (window as any).cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries() as any[]) if (!e.hadRecentInput) (window as any).cls += e.value; }).observe({ type: 'layout-shift' }); });
  await send.click();
  const done = page.getByText('Thank you. Your message is with us.'); await expect(done).toBeVisible({ timeout: 6000 }); await page.waitForTimeout(1500);
  expect(await page.evaluate(() => (window as any).cls)).toBeLessThan(0.005);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(h);
  await expect(done).toBeInViewport({ ratio: 1 });
  // A card that fits on the screen holds the message in its middle. A taller one shows little more than the message.
  const g = await page.evaluate(() => { const m = document.querySelector('main .form__done')!.getBoundingClientRect(), c = document.querySelector('main .swap')!.closest('.sheet')!.getBoundingClientRect(); return { above: m.top - Math.max(0, c.top), below: Math.min(innerHeight, c.bottom) - m.bottom, mid: m.top - c.top - (c.bottom - m.bottom), fits: (document.querySelector('main .swap') as HTMLElement).dataset.at === 'mid' }; });
  if (g.fits) expect(Math.abs(g.mid)).toBeLessThan(3); else { expect(g.above).toBeLessThan(110); expect(g.below).toBeLessThan(60); }
});
test('a failed send keeps the button in its place and the focus on it', async ({ page, allow }) => {
  allow.push(/enquiry\.php|status of 500/);
  await open(page, '/product/640-mini/');
  await page.route('**/api/enquiry.php', (r) => r.fulfill({ status: 500, json: { ok: false } }));
  const { f, send } = await fill(page), at = () => send.evaluate((e) => e.getBoundingClientRect().top + scrollY), y0 = await at();
  await send.focus(); await page.keyboard.press('Enter');
  const fail = f.getByRole('alert'); await expect(fail).toBeVisible({ timeout: 6000 });
  expect(await at()).toBe(y0); await expect(send).toBeFocused();
  expect(await fail.evaluate((e) => e.getBoundingClientRect().top)).toBeGreaterThan(await send.evaluate((e) => e.getBoundingClientRect().bottom));
});
test('an error never runs into what follows it, at any width', async ({ page }) => {
  for (const [w, h] of [[360, 640], [768, 1024], [1366, 768]]) {
    await page.setViewportSize({ width: w, height: h }); await open(page, '/product/640-mini/');
    const forms = [page.getByRole('form', { name: /Request a quote/ }), page.getByRole('form', { name: 'Newsletter' })];
    for (const f of forms) { await f.scrollIntoViewIfNeeded(); await f.locator('button[type=submit]').click(); }
    await expect(page.locator('.field__err')).toHaveCount(6);
    expect(await page.evaluate(() => [...document.querySelectorAll('.field__err')].flatMap((e) => {
      const a = e.getBoundingClientRect(), form = e.closest('form')!;
      return [...form.querySelectorAll('label, .field__box, .check input, button, .form__count')].filter((o) => o.closest('.field') !== e.closest('.field') || o.matches('button')).map((o) => o.getBoundingClientRect()).filter((c) => c.top >= a.top - 1 && c.top < a.bottom + 8 && c.left < a.right && c.right > a.left).map((c) => `${e.textContent} meets ${Math.round(c.top - a.bottom)}px`);
    })), `${w}`).toEqual([]);
  }
});
test('the phone dock stays out of the way of forms and the footer', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone');
  const away = (sel = '.dock') => expect(page.locator(sel)).toHaveAttribute('data-away', '');
  await open(page, '/engineering/'); await away();
  await jump(page, 1500); await expect(page.locator('.dock')).not.toHaveAttribute('data-away');
  await jump(page, 99999); await away();
  await open(page, '/contact-us/'); await page.evaluate(() => document.querySelector('#quote')!.scrollIntoView()); await away();
});
test('a drawing’s parts never count as the footer', async ({ page }) => {
  await open(page, '/flcos-displays/');
  // Its feet are drawn as ellipses with the class "foot".
  const e = page.locator('main svg .foot').first(); await e.scrollIntoViewIfNeeded();
  await page.evaluate(() => { const r = document.querySelector('main svg .foot')!.getBoundingClientRect(); scrollBy({ top: r.top - 36, behavior: 'instant' }); });
  await expect(page.locator('.head')).toHaveAttribute('data-ground', 'night');
  if (!desktop(page)) { await page.evaluate(() => { const r = document.querySelector('main svg .foot')!.getBoundingClientRect(); scrollBy({ top: r.top - innerHeight / 2, behavior: 'instant' }); }); await expect(page.locator('.dock')).not.toHaveAttribute('data-away'); }
});
test('a low window shows one bar at a time', async ({ page }) => {
  await page.setViewportSize({ width: 683, height: 384 });
  await open(page, '/engineering/');
  const both = () => page.evaluate(() => !document.querySelector('.head')!.hasAttribute('data-away') && !document.querySelector('.dock')!.hasAttribute('data-away'));
  for (const to of [1400, 1100, 1700, 1500, 2600, 2300]) { await jump(page, to); await page.waitForTimeout(150); expect(await both(), `at ${to}`).toBe(false); }
});
test('the phone menu covers the header’s bar, keeps its links below it, and never stays behind when the screen turns', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone');
  await open(page, '/engineering/'); await jump(page, 700); await expect(page.locator('.head')).toHaveAttribute('data-away', ''); await jump(page, 600); await expect(page.locator('.head')).not.toHaveAttribute('data-away');
  await page.locator('button.burger').click(); await expect(page.locator('.menu')).toHaveClass(/is-open/);
  const list = page.locator('.menu > nav'); await list.evaluate((e) => { e.scrollTop = 999; });
  expect(await list.evaluate((e) => e.getBoundingClientRect().top)).toBe(await page.locator('.head').evaluate((e) => (e as HTMLElement).offsetHeight));
  // A link: the sheet lifts from the finished page.
  await page.evaluate(() => { const seen = ((window as any).low = [] as number[]); const look = () => { if (location.pathname === '/markets/') seen.push(+getComputedStyle(document.querySelector('main')!).opacity); requestAnimationFrame(look); }; look(); });
  await page.locator('.menu__main a[href="/markets/"]').click(); await page.waitForURL('**/markets/'); await expect(page.locator('.menu')).not.toBeVisible();
  expect(await page.evaluate(() => Math.min(...(window as any).low))).toBe(1);
  await expect(page.locator('.head')).not.toHaveAttribute('data-menu');
  await page.locator('button.burger').click(); expect(await list.evaluate((e) => e.scrollTop)).toBe(0); await expect(page.locator('html')).toHaveClass(/is-locked/);
  await page.setViewportSize({ width: 1280, height: 800 }); await expect(page.locator('html')).not.toHaveClass(/is-locked/);
});
test('the header starts the same at a target, whatever page came before', async ({ page }) => {
  for (const from of [0, 99999]) {
    await open(page, '/engineering/'); await jump(page, from); await page.waitForTimeout(100);
    await go(page, '/products/#media-processors'); await page.waitForURL('**/products/#media-processors'); await still(page);
    await expect(page.locator('.head')).toHaveAttribute('data-away', '');
  }
  await go(page, '/news/'); await page.waitForURL('**/news/'); await expect(page.locator('.head')).not.toHaveAttribute('data-away');
});
test('the names in the header stay on one line at every width that shows them @desktop', async ({ page }) => {
  for (const width of [1152, 1280, 1366]) { await page.setViewportSize({ width, height: 800 }); await open(page, '/markets/'); expect(await page.evaluate(() => [...document.querySelectorAll('.nav > ul > li > a')].filter((a) => (a as HTMLElement).offsetHeight > 46).length + (document.querySelector('.head__in')!.scrollWidth > document.querySelector('.head__in')!.clientWidth ? 1 : 0))).toBe(0); }
});
