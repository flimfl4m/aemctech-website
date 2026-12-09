import AxeBuilder from '@axe-core/playwright';
import { expect, live, open, rest, test } from './base';

const ROUTES = ['/', '/about-us/', '/products/', '/oled-displays/', '/flcos-displays/', '/next-level-media-processors/', '/engineering/', '/markets/', '/news/', '/contact-us/', '/cart/', '/checkout/', '/404/', '/product/truvision-640-pro/', '/product/640-mini/', '/product/fhd120/', '/product/quad-vga-flcd-module/', '/product/erg1045-the-ultimate-thermal-isp-and-ai-processor/', '/product/ighost-protocol/', '/thermal-cores-and-ai-vision-for-dominance/'];

for (const p of ROUTES) {
  test(`loads ${p} @smoke`, async ({ page }) => {
    await open(page, p);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page).toHaveTitle(/AEMC Technologies|The Evolution of Compact/);
    expect(new URL(page.url()).pathname).toBe(p);
  });
  test(`accessible ${p}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, p);
    if (p === '/cart/' || p === '/checkout/') { await page.evaluate(() => localStorage.setItem('aemc-cart', '{"v":1,"items":{"640-mini":2}}')); await page.reload(); await live(page); await page.getByText('$6,568.00').first().waitFor(); }
    await rest(page);
    const r = await new AxeBuilder({ page }).analyze();
    // axe cannot see past a fixed bar to what lies under it (over night the header's breath of night makes it ask, not fail). So its words are measured here too.
    expect(await page.evaluate(() => {
      const rgb = (c: string) => c.match(/[\d.]+/g)!.map(Number), lum = (c: string) => rgb(c).slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
      return [...document.querySelectorAll('.head .nav > ul > li > a')].filter((e) => e.getBoundingClientRect().width).map((e) => { const r = e.getBoundingClientRect(), g = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).map((x) => getComputedStyle(x).backgroundColor).find((c) => (rgb(c)[3] ?? 1) === 1)!, [a, b] = [lum(getComputedStyle(e).color), lum(g)].sort((x, y) => y - x); return { t: e.textContent, ratio: (a + 0.05) / (b + 0.05) }; }).filter((x) => x.ratio < 4.5);
    }), 'the header on its ground').toEqual([]);
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  });
}

test('an unknown address goes to /404/', async ({ page }) => {
  await page.goto('/no/such/page/'); await page.waitForURL('**/404/'); await live(page);
});
test('an unknown product and post end at /404/', async ({ page, allow }) => {
  allow.push(/api\/(product|news)\.php|status of 404/);
  for (const p of ['/product/no-such-product/', '/no-such-post/']) { await page.goto(p); await page.waitForURL('**/404/'); await live(page); }
});
test('old addresses lead to their new homes', async ({ page }) => {
  for (const [from, to] of [['/shop/', '/products/#order-online'], ['/our-services/', '/engineering/'], ['/product-category/mini-thermal-scope/', '/products/#thermal-scopes']]) { await page.goto(from); await page.waitForURL(`**${to}`); await live(page); }
});
test('targets are big enough for a thumb', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone');
  for (const p of ['/', '/products/', '/product/640-mini/', '/contact-us/', '/news/']) {
    await open(page, p); await rest(page);
    const small = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('a, button, input, select, textarea')].filter((e) => { if (e.closest('p, .pub-prose, .hp, .sr-only, figcaption') || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return false; const r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'); const h = Math.max(r.height, a.position === 'absolute' ? parseFloat(a.height) || 0 : 0), l = (e as HTMLInputElement).labels?.[0]?.getBoundingClientRect(); return Math.max(h, l?.height ?? 0) < 43.5 || Math.max(r.width, l?.width ?? 0) < 23.5; }).map((e) => `${e.tagName}.${e.className} "${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24)}" ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));
    expect(small, p).toEqual([]);
  }
});
test('navigation keeps the page, moves focus and updates the head @smoke', async ({ page }) => {
  await open(page, '/about-us/');
  await page.evaluate(() => { (window as any).same = 1; });
  if (page.viewportSize()!.width < 768) await page.locator('footer').getByText('Quick links').click();
  await page.locator('footer').getByRole('link', { name: 'Engineering', exact: true }).first().click();
  await page.waitForURL('**/engineering/');
  await expect(page).toHaveTitle(/Engineering/);
  expect(await page.evaluate(() => (window as any).same)).toBe(1);
  await expect(page.locator('h1')).toBeFocused();
  await page.goBack(); await expect(page).toHaveTitle(/About/);
});
