import { expect, live, open, test } from './base';
import type { Page } from '@playwright/test';

const firstInput = async (page: Page) => { if ((page.viewportSize()?.width ?? 0) < 1024) await page.evaluate(() => scrollTo(0, 60)); else { await page.mouse.move(300, 300); await page.mouse.move(340, 320); } };
test('without JavaScript every page still reads', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false }), page = await ctx.newPage();
  for (const [p, text] of [['/', 'Built-in shutter with FFC'], ['/products/', 'TruVision 640 PRO'], ['/product/640-mini/', '$3,284.00'], ['/oled-displays/', 'Each pixel emits its own light'], ['/thermal-cores-and-ai-vision-for-dominance/', 'Thermal']]) { await page.goto(p); await expect(page.locator('main').getByText(text).first()).toBeVisible(); }
  await ctx.close();
});
for (const [name, path, fact] of [['thermal core', '/product/truvision-640-pro/', '12.5'], ['monocular', '/product/640-mini/', '235'], ['oled', '/product/fhd120/', '1.2'], ['flcos', '/product/quad-vga-flcd-module/', '17.6']] as const) {
  test(`schematic: ${name}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, path);
    const s = page.locator('.sch--full').first(), slider = s.getByRole('slider');
    await s.scrollIntoViewIfNeeded();
    await expect(s.locator('.sch__labels')).toContainText(fact);
    await expect(s).toHaveAttribute('data-k', '1.00');
    await slider.focus(); await page.keyboard.press('Home'); await expect(s).toHaveAttribute('data-k', '0.00'); await expect(slider).toHaveAttribute('aria-valuetext', 'Assembled');
    await page.keyboard.press('ArrowRight'); await expect(s).toHaveAttribute('data-k', '0.01');
    await page.keyboard.press('End'); await expect(s).toHaveAttribute('data-k', '1.00');
    await s.locator('.sch__labels button').first().focus(); await expect(s).toHaveClass(/has-on/);
    await s.locator('.sch__play').click(); await expect(s).toHaveAttribute('data-k', '0.00');
  });
}
test('without JavaScript the phone menu opens and closes as a target', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), page = await ctx.newPage();
  await page.goto('/products/');
  await page.getByRole('link', { name: 'Menu' }).click();
  await expect(page.locator('#menu')).toBeVisible(); await expect(page.locator('#menu').getByRole('link', { name: 'Contact Us' })).toBeInViewport();
  await expect(page.locator('.head')).toHaveCSS('position', 'fixed');
  // Closing leaves the page where it stands (here moved under the sheet, as a page with its header in view could be).
  await page.evaluate(() => scrollTo(0, 1500));
  await page.getByRole('link', { name: 'Close the menu' }).click(); await expect(page.locator('#menu')).toBeHidden();
  expect(await page.evaluate(() => scrollY), 'where the page stood').toBe(1500);
  await ctx.close();
});
test('on paper: flat, dark words, nothing to press or to skip @desktop', async ({ page }) => {
  for (const path of ['/', '/product/640-mini/', '/engineering/', '/products/']) {
    await open(page, path);
    await page.evaluate(() => dispatchEvent(new Event('beforeprint'))); await page.emulateMedia({ media: 'print' });
    const r = await page.evaluate(() => ({
      stage: document.documentElement.classList.contains('stage'),
      shown: [...document.querySelectorAll('.skip, .dock, .qty, main .btn:not([href^="tel:"]), main form')].filter((e) => e.getClientRects().length).map((e) => e.className),
      pale: [...document.querySelectorAll('main :is(h1, h2, h3, p, dd, dt, li, a)')].filter((e) => e.getClientRects().length && !e.closest('[aria-hidden="true"]')).map((e) => [e, getComputedStyle(e).color.match(/[\d.]+/g)!.slice(0, 3).map((v) => +v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))] as const).filter(([, c]) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722 > 0.3).map(([e]) => e.textContent!.slice(0, 30)),
    }));
    expect(r, path).toEqual({ stage: false, shown: [], pale: [] });
    await page.emulateMedia({ media: 'screen' }); await page.evaluate(() => dispatchEvent(new Event('afterprint')));
    if (path === '/') expect(await page.evaluate(() => document.documentElement.classList.contains('stage'))).toBe(true);
  }
});
test('a schematic plays by itself when it scrolls into view', async ({ page }) => {
  await open(page, '/product/640-mini/');
  const s = page.locator('.sch--full').first();
  await firstInput(page);
  await s.evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * 1.2, behavior: 'instant' })); await page.waitForTimeout(400);
  await expect(s).toHaveAttribute('data-k', '0.00');
  await s.evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 90, behavior: 'instant' }));
  await expect(s).toHaveAttribute('data-k', '1.00', { timeout: 8000 });
});
test('View in 3D opens, turns and closes', async ({ page }) => {
  await open(page, '/product/truvision-640-pro/');
  const b = page.getByRole('button', { name: 'View in 3D' });
  await b.scrollIntoViewIfNeeded(); await b.click();
  const c = page.getByRole('img', { name: /Thermal core in 3D/ });
  await expect(c).toBeVisible({ timeout: 15_000 }); await page.waitForTimeout(600);
  const a = (await c.screenshot()).toString('base64'); await c.focus(); for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight'); await page.waitForTimeout(400);
  expect((await c.screenshot()).toString('base64')).not.toBe(a);
  await page.getByRole('button', { name: 'Back to the drawing' }).click(); await expect(page.locator('.sch--full').first()).toBeVisible();
});
test('the keyboard reaches everything @desktop', async ({ page }) => {
  await open(page, '/');
  await page.keyboard.press('Tab'); await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  const t = page.getByRole('button', { name: 'Product lines' }); await t.focus(); await page.keyboard.press('Enter'); await expect(t).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab'); await page.keyboard.press('Escape'); await expect(t).toHaveAttribute('aria-expanded', 'false'); await expect(t).toBeFocused();
  // Tab through a product page: focus is always visible on screen and never behind the header.
  await open(page, '/product/640-mini/');
  for (let i = 0; i < 60; i++) { await page.keyboard.press('Tab'); const r = await page.evaluate(() => { const e = document.activeElement!; if (e === document.body) return null; const b = e.getBoundingClientRect(), h = document.querySelector('.head')!; const head = h.hasAttribute('data-away') || h.contains(e) ? 0 : h.getBoundingClientRect().bottom; return { t: `${e.tagName} ${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30)}`, ok: b.bottom > head && b.top < innerHeight && b.width > 0 }; }); if (!r) break; await expect.poll(async () => page.evaluate(() => { const b = document.activeElement!.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; }), { message: r.t }).toBe(true); }
});
test('the phone menu opens, traps focus and closes', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone');
  await open(page, '/');
  const b = page.getByRole('button', { name: 'Menu' }); await b.tap(); await expect(b).toHaveAttribute('aria-expanded', 'true');
  for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement?.closest('.head, .menu'))).toBe(true); }
  await page.keyboard.press('Escape'); await expect(b).toBeFocused();
  // The dock's actions stay at hand under the sheet.
  await b.tap(); for (const name of ['Get A Quote', 'Call']) await expect(page.locator('.menu').getByRole('link', { name })).toBeInViewport({ ratio: 1 });
  await b.tap(); await expect(b).toHaveAttribute('aria-expanded', 'false');
  await b.tap(); await page.locator('.menu').getByRole('link', { name: /Contact/ }).first().tap(); await page.waitForURL('**/contact-us/'); await live(page);
});
