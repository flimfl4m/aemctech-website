import { expect, live, open, test } from './base';
import { call, clearMail, mails, reset, setup, sql, OWNER } from '../api/client.mjs';

test.describe.configure({ mode: 'serial' });
test.beforeAll(async () => { await reset(); clearMail(); await setup(); });
test.beforeEach(() => { sql('DELETE FROM rate_limits'); });

const details = async (page: any) => {
  for (const [l, v] of [['Full Name', 'Sample Customer'], ['Email', 'customer@example.com'], ['Phone', '602 555 0100'], ['Street address', '1 Example Street'], ['City', 'Phoenix'], ['State or region', 'AZ'], ['ZIP or postal code', '85022']]) await page.getByRole('form', { name: 'Order request' }).getByLabel(l, { exact: true }).fill(v);
  await page.getByLabel(/handle my order request/).check();
};
const signIn = async (page: any) => { await page.goto('/admin/'); await page.getByLabel('Email').fill(OWNER.email); await page.getByLabel('Password').fill(OWNER.password); await page.getByRole('button', { name: 'Sign in' }).click(); await page.getByRole('heading', { name: 'Dashboard' }).waitFor(); };

test('contact form: errors, then sent', async ({ page }) => {
  await open(page, '/contact-us/?topic=engineering');
  const f = page.getByRole('form', { name: 'Contact form' });
  await f.getByRole('button', { name: 'Send' }).click();
  await expect(f.getByText('Enter your name.')).toBeVisible(); await expect(f.getByLabel('Full Name')).toBeFocused(); await expect(f.getByLabel('Question Type')).toHaveValue('engineering');
  await f.getByLabel('Full Name').fill('Sample Person'); await f.getByLabel('Email', { exact: true }).fill('person@example.com'); await f.getByLabel('Message').fill('A message for the browser test.'); await f.getByRole('checkbox').check();
  await f.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('Thank you. Your message is with us.')).toBeVisible();
  expect(mails().some((m: any) => m.headers['reply-to']?.includes('person@example.com'))).toBe(true);
});
test('a form that cannot be sent keeps what was typed', async ({ page, allow }) => {
  allow.push(/enquiry\.php|ERR_FAILED|Failed to load/);
  await page.route('**/api/enquiry.php', (r) => r.abort());
  await open(page, '/contact-us/');
  const f = page.getByRole('form', { name: 'Contact form' });
  await f.getByLabel('Full Name').fill('Sample Person'); await f.getByLabel('Email', { exact: true }).fill('person@example.com'); await f.getByLabel('Question Type').selectOption('other'); await f.getByLabel('Message').fill('A message for the browser test.'); await f.getByRole('checkbox').check(); await f.getByRole('button', { name: 'Send' }).click();
  await expect(f.getByRole('alert')).toContainText('nothing you typed is lost'); await expect(f.getByLabel('Message')).toHaveValue('A message for the browser test.');
});
test('quote form and newsletter, by keyboard', async ({ page }) => {
  await open(page, '/product/fhd120/');
  const f = page.getByRole('form', { name: 'Request a quote for FHD120' });
  await f.getByLabel('Full Name').focus(); await page.keyboard.type('Sample Person'); await page.keyboard.press('Tab'); await page.keyboard.type('person@example.com'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.type('Ten of these, please.'); await page.keyboard.press('Tab'); await page.keyboard.press('Space'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
  await expect(page.getByText('Thank you. Your message is with us.')).toBeVisible();
  const n = page.getByRole('form', { name: 'Newsletter' }); await n.getByLabel('Email').fill('reader@example.com'); await n.getByRole('checkbox').check(); await n.getByRole('button', { name: 'Subscribe' }).click();
  await expect(page.getByText('If this address is new to the list')).toBeVisible();
});
test('a product with no file yet renders from the API', async ({ page }) => {
  await page.route('**/product/640-mini/', async (r) => { if (r.request().resourceType() !== 'document') return r.continue(); const home = await page.request.get('/'); return r.fulfill({ response: home }); });
  await open(page, '/product/640-mini/');
  await expect(page.locator('h1')).toHaveText('irARM 640-Mini'); await expect(page.getByText('$3,284.00').first()).toBeVisible(); await expect(page).toHaveTitle(/irARM 640-Mini/);
});

test('the shop, end to end', async ({ page }) => {
  test.slow();
  await open(page, '/products/#order-online');
  await expect(page.locator('.pub-card:visible')).toHaveCount(9);
  await open(page, '/product/640-mini/');
  await page.getByRole('button', { name: 'Add to cart' }).click(); await expect(page.getByRole('button', { name: 'Added' })).toBeVisible();
  await open(page, '/product/ighost-protocol/'); await page.getByRole('button', { name: 'One more' }).click(); await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.locator('.cart-btn').click(); await page.waitForURL('**/cart/');
  await expect(page.locator('.cart__sum strong')).toHaveText('$4,482.00');
  await page.getByLabel('Quantity of irARM 640-Mini').fill('2'); await expect(page.locator('.cart__sum strong')).toHaveText('$7,766.00');
  await page.reload(); await live(page); await expect(page.locator('.cart__sum strong')).toHaveText('$7,766.00');
  await page.getByRole('link', { name: 'Checkout' }).click(); await page.waitForURL('**/checkout/');
  await page.getByRole('button', { name: 'Place order request' }).click(); await expect(page.getByText('Enter your name.')).toBeVisible(); await expect(page.getByText('Check 8 fields')).toBeVisible();
  await details(page); clearMail(); await page.getByRole('button', { name: 'Place order request' }).click();
  const done = page.getByRole('heading', { name: /^Order request AEMC-\w+ received$/ }); await expect(done).toBeVisible();
  const number = /AEMC-\w+/.exec((await done.textContent())!)![0];
  expect(mails()).toHaveLength(2); expect(await page.evaluate(() => localStorage.getItem('aemc-cart'))).toBe('{"v":1,"items":{}}');
  await signIn(page); await page.getByRole('link', { name: number }).click(); await expect(page.getByRole('cell', { name: '$7,766.00' })).toBeVisible();
});
test('a price that changes while the cart is open', async ({ page, allow }) => {
  allow.push(/order\.php|status of 409/);
  await open(page, '/product/640-mini/'); await page.getByRole('button', { name: 'Add to cart' }).click(); await open(page, '/checkout/'); await page.getByText('$3,284.00').first().waitFor(); await details(page);
  sql("UPDATE products SET price_cents = 300000 WHERE slug = '640-mini'; UPDATE settings SET value = value + 1 WHERE name = 'content_revision'");
  await page.getByRole('button', { name: 'Place order request' }).click();
  await expect(page.getByText('A price has changed since you opened this page.')).toBeVisible(); await expect(page.locator('.checkout__sum')).toContainText('$3,000.00');
  sql("UPDATE products SET price_cents = 328400 WHERE slug = '640-mini'; UPDATE settings SET value = value + 1 WHERE name = 'content_revision'");
});

test('the admin, end to end @desktop', async ({ page }) => {
  test.slow();
  await signIn(page);
  await page.getByRole('link', { name: 'Add product' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Test Core 1'); await page.getByLabel('Line', { exact: true }).selectOption({ label: 'Thermal Cores & Components' }); await page.getByLabel('Summary').fill('A product made by the browser test.'); await page.getByLabel('Description').fill('First **bold** line.');
  await expect(page.locator('.prev strong')).toHaveText('bold'); await expect(page.getByLabel('Web address')).toHaveValue('test-core-1');
  await page.getByRole('tab', { name: 'Price' }).click(); await page.getByLabel('Sold online').check(); await page.getByLabel('Price in US dollars').fill('1,234.50'); await expect(page.locator('.big')).toHaveText('$1,234.50');
  await page.getByRole('tab', { name: 'Specifications' }).click(); await page.getByRole('button', { name: 'Add group' }).click(); await page.getByLabel('Group title').fill('Housing'); await page.getByLabel('Label', { exact: true }).fill('Weight'); await page.getByLabel('Value of Weight').fill('99 g'); await page.getByLabel('Shown in the schematic as (Weight)').selectOption('weight');
  await expect(page.locator('.sch__labels')).toContainText('99 g');
  await page.getByRole('button', { name: 'Save draft' }).click(); await expect(page.getByRole('status')).toContainText('Draft saved');
  await page.getByRole('tab', { name: 'Media' }).click(); await page.getByLabel('Drop pictures here, or choose them').setInputFiles('public/icons/icon-512.png'); await expect(page.locator('.pics li')).toHaveCount(1, { timeout: 15_000 });
  // Unsaved work is guarded.
  await page.getByRole('tab', { name: 'Details' }).click(); await page.getByLabel('SKU').fill('T-1'); await page.getByRole('link', { name: 'Orders' }).click(); await expect(page.getByRole('heading', { name: 'Leave without saving?' })).toBeVisible(); await page.getByRole('button', { name: 'Cancel' }).click(); await expect(page.getByLabel('SKU')).toHaveValue('T-1');
  await page.getByRole('button', { name: 'Publish' }).click(); await expect(page.getByRole('status')).toContainText('Live at /product/test-core-1/');
  await open(page, '/products/'); await expect(page.getByRole('link', { name: 'Test Core 1' })).toHaveCount(1);
  await open(page, '/product/test-core-1/'); await expect(page.locator('html')).toHaveAttribute('data-path', '/product/test-core-1/'); await expect(page.locator('.sch__labels')).toContainText('99'); await page.getByRole('button', { name: 'Add to cart' }).click();
  await open(page, '/checkout/'); await page.getByText('$1,234.50').first().waitFor(); await details(page); await page.getByRole('button', { name: 'Place order request' }).click(); await expect(page.getByRole('heading', { name: /^Order request/ })).toBeVisible();
  await page.goto('/admin/#/orders'); await page.locator('tbody a').first().click(); await page.getByRole('heading', { name: 'Progress' }).waitFor(); await page.getByLabel('Status').selectOption('confirmed'); await page.getByRole('button', { name: 'Save' }).click(); await expect(page.getByText('new to confirmed')).toBeVisible();
  await page.goto('/admin/#/products'); await page.getByLabel('Search').fill('Test Core'); await page.getByRole('button', { name: 'Move Test Core 1 to Trash' }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Move to Trash' }).click(); await expect(page.getByText('Test Core 1 is in the Trash.')).toBeVisible();
  expect(await (await page.request.get('/product/test-core-1/')).text()).toContain('data-path="/"');
  await open(page, '/products/'); await expect(page.getByRole('link', { name: 'Test Core 1' })).toHaveCount(0);
  await page.goto('/admin/#/products/trash'); await page.getByRole('button', { name: 'Delete permanently' }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Delete permanently' }).click(); await expect(page.getByText('The Trash is empty.')).toBeVisible();
});
test('every admin screen opens and is accessible @desktop', async ({ page }) => {
  const { default: AxeBuilder } = await import('@axe-core/playwright');
  const who = { consent: '1', _elapsed: 9000, email: 'customer@example.com', name: 'Sample Customer' };
  await call('/api/order.php', { json: { ...who, phone: '602 555 0100', country: 'US', address1: '1 Example Street', city: 'Phoenix', region: 'AZ', postal_code: '85022', items: [{ slug: '640-mini', qty: 1 }] } });
  await call('/api/enquiry.php', { json: { ...who, form: 'quote', product: 'fhd120', message: 'A sample enquiry for the test.' } });
  await signIn(page); const bad: string[] = [];
  for (const h of ['/', '/orders', '/orders/1', '/enquiries', '/enquiries/1', '/products', '/products/1', '/products/trash', '/lines', '/news', '/news/1', '/documents', '/subscribers', '/users', '/settings', '/activity', '/password']) {
    await page.goto(`/admin/#${h}`); await page.waitForLoadState('networkidle'); await page.waitForTimeout(150);
    const r = await new AxeBuilder({ page }).analyze();
    bad.push(...r.violations.map((v) => `${h} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`));
  }
  expect(bad).toEqual([]);
});
test('hostile names are shown as text', async ({ page }) => {
  const { Admin } = await import('../api/client.mjs'); const a = new Admin(); const name = '<img src=x onerror=alert(1)>"\'</script>%%NAME%%<!--slot:data-->';
  await a.post('session.php', { action: 'login', email: OWNER.email, password: OWNER.password });
  const cat = (await a.get('categories.php')).j.rows[0].id;
  const p = await a.post('products.php', { action: 'save', publish: 1, name, slug: 'hostile', summary: name, description_md: name, category_id: cat, highlights: [name.slice(0, 60)], specs: [{ title: name, rows: [{ label: name, value: name }] }] });
  const q = await a.post('posts.php', { action: 'save', publish: 1, title: name, slug: 'hostile-post', excerpt: name, description: name, body_md: name });
  expect([p.j.ok, q.j.ok]).toEqual([true, true]);
  for (const u of ['/product/hostile/', '/hostile-post/']) { await open(page, u); await expect(page.locator('h1')).toHaveText(name); }
  await open(page, '/products/'); await expect(page.getByRole('link', { name }).first()).toBeVisible(); await open(page, '/news/'); await expect(page.getByText(name).first()).toBeVisible();
  for (const [f, id] of [['products.php', p.j.id], ['posts.php', q.j.id]]) { await a.post(f, { action: 'trash', id }); await a.post(f, { action: 'delete', id }); }
});
test('the filter: one flat grid, one line, all of it', async ({ page }) => {
  await open(page, '/products/');
  const at = (f: string) => page.locator(`.pub-chips a[data-filter="${f}"]`);
  await at('order-online').click();
  await expect(page.locator('.pub-grid:visible')).toHaveCount(1); await expect(page.locator('.pub-card:visible')).toHaveCount(9); await expect(page.locator('.pub-line:visible h2')).toHaveText('Order online');
  // Quick presses: the last one counts, and nothing stays half faded.
  await at('thermal-cores').click(); await at('thermal-scopes').click();
  await expect(page.locator('.pub-line:visible')).toHaveCount(1); await expect(page.locator('.pub-card:visible')).toHaveCount(6); await expect(at('thermal-scopes')).toHaveAttribute('aria-current', 'true'); await expect(page.locator('.pub-lines')).toHaveCSS('opacity', '1');
  await at('all').click(); await expect(page.locator('.pub-line:visible')).toHaveCount(7); await expect(page.locator('.pub-opener:visible')).toHaveCount(3);
});
test('a product: price and main button at once, nothing moves on adding, four related cards', async ({ page }) => {
  await open(page, '/product/640-mini/');
  const box = page.locator('.pub-buy'), where = () => page.locator('.pub-buy, .pub-buy .btn, .pub-buy .qty, .p-top h1').evaluateAll((l) => l.map((e) => { const r = (e as HTMLElement); return [r.offsetLeft, r.offsetTop, r.offsetWidth, r.offsetHeight].join(); }));
  await expect(box.locator('.pub-price')).toBeInViewport({ ratio: 1 }); await expect(box.getByRole('button', { name: 'Add to cart' })).toBeInViewport({ ratio: 1 });
  await expect(box.getByRole('link', { name: 'View cart' })).toHaveCount(0);
  const was = await where();
  for (const n of [1, 2]) {
    await box.getByRole('button', { name: 'Add to cart' }).click(); await expect(box.getByRole('button', { name: 'Added' })).toBeVisible();
    await expect(box.getByRole('link', { name: new RegExp(`^View cart ?, items: ${n}$`) })).toBeVisible(); expect(await where()).toEqual(was); await expect(page.locator('.cart-btn')).toContainText(String(n));
  }
  await expect(page.locator('#related .pub-card')).toHaveCount(4);
  // A short phone too.
  if (page.viewportSize()!.width < 768) { await page.setViewportSize({ width: 360, height: 640 }); await page.evaluate(() => localStorage.clear()); await open(page, '/product/640-mini/'); await expect(box.locator('.pub-price')).toBeInViewport({ ratio: 1 }); await expect(box.getByRole('button', { name: 'Add to cart' })).toBeInViewport({ ratio: 1 }); }
});
test('the large view: keys, a swipe, the backdrop, and the page stays put', async ({ page, isMobile }) => {
  await open(page, '/product/640-mini/');
  const box = page.locator('.box'), thumb = page.locator('.pub-thumbs a[data-n="1"]');
  await thumb.click(); await expect(box).toBeVisible(); await expect(box).toContainText('2 / 14'); await expect(page.locator('html')).toHaveClass(/is-locked/); await expect(box.getByRole('button', { name: 'Close' })).toBeFocused();
  await page.keyboard.press('ArrowRight'); await expect(box).toContainText('3 / 14'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await expect(box).toContainText('1 / 14');
  await box.getByRole('button', { name: 'Previous picture' }).click(); await expect(box).toContainText('14 / 14'); await box.getByRole('button', { name: 'Next picture' }).click(); await expect(box).toContainText('1 / 14');
  if (isMobile) {
    const c = await page.context().newCDPSession(page), touch = (type: string, x?: number) => c.send('Input.dispatchTouchEvent', { type: type as any, touchPoints: x === undefined ? [] : [{ x, y: 400 }] });
    await page.waitForTimeout(500); await touch('touchStart', 300); for (let x = 280; x > 120; x -= 20) await touch('touchMove', x); await touch('touchEnd'); await expect(box).toContainText('2 / 14');
  }
  await page.keyboard.press('Escape'); await expect(box).toHaveCount(0); await expect(page.locator('html')).not.toHaveClass(/is-locked/); expect(await page.evaluate(() => scrollY)).toBe(0);
  await thumb.click(); await expect(box).toBeVisible(); await page.waitForTimeout(500); await page.mouse.click(8, isMobile ? 120 : 300); await expect(box).toHaveCount(0); await expect(thumb).toBeFocused();
});
test('every grid closes, and the published pages are whole without a script', async ({ page, browser }) => {
  await open(page, '/products/');
  const open2 = await page.locator('.pub-grid').evaluateAll((l) => l.filter((g) => { const G = g.getBoundingClientRect(), last = g.lastElementChild!.getBoundingClientRect(); return Math.abs(last.right - G.right) > 2; }).length);
  expect(open2).toBe(0);
  const ctx = await browser.newContext({ javaScriptEnabled: false }), p = await ctx.newPage();
  await p.goto('/product/truvision-640-19-kit/');
  await expect(p.locator('.sch__labels')).toContainText('19 mm'); await expect(p.locator('.pub-wedge b')).toHaveText(['23.16°', '17.37°']); await expect(p.locator('.pub-buy').getByRole('link', { name: 'Request a Quote' })).toBeVisible(); await expect(p.locator('#quote')).toContainText('info@advancedemc.com');
  await p.goto('/product/640-mini/'); await expect(p.locator('.pub-thumbs a:visible')).toHaveCount(13); await expect(p.getByRole('button', { name: 'Add to cart' })).toBeHidden();
  // All of them in one row, which scrolls: the main picture keeps its size.
  expect(new Set(await p.locator('.pub-thumbs a').evaluateAll((l) => l.map((a) => Math.round(a.getBoundingClientRect().top)))).size).toBe(1);
  expect(await p.content()).not.toMatch(/%%\w+%%/);
  await ctx.close();
});
test('thermal products in heat: always captioned, never at rest on the product @desktop', async ({ page }) => {
  await open(page, '/product/640-mini/');
  await page.mouse.move(300, 300); await page.mouse.move(320, 320);
  const f = page.locator('.finder--pass'); await expect(f).toHaveCSS('opacity', '1'); await expect(f).toContainText('Illustrative palette');
  await page.mouse.move(1100, 160); await expect(f).toHaveCSS('opacity', '0');
  await open(page, '/products/');
  // In a corner of its panel the window is still whole, caption included.
  const panel = page.locator('.pub-opener.night'), win = panel.locator('.finder__win'); await panel.scrollIntoViewIfNeeded(); const P = (await panel.boundingBox())!; await page.mouse.move(P.x + P.width - 5, P.y + P.height - 5, { steps: 5 }); await page.waitForTimeout(1200);
  const C = (await win.locator('span').boundingBox())!, Q = (await panel.boundingBox())!; expect(C.x + C.width).toBeLessThan(Q.x + Q.width); expect(C.y + C.height).toBeLessThan(Q.y + Q.height);
  const card = page.locator('.pub-card[data-slug="truvision-640"]'); await card.scrollIntoViewIfNeeded(); await card.hover(); await expect(card.locator('.pub-plate__heat')).toContainText('Illustrative palette');
  await page.locator('.pub-card[data-slug="fhd120"]').hover(); expect(await page.locator('[data-slug="fhd120"] .pub-plate__heat').count()).toBe(0);
});
test('a product without a picture: its name once, on a dark stage, and pictures in the middle of their plates', async ({ page }) => {
  await open(page, '/products/');
  const card = page.locator('.pub-line .pub-card[data-slug="ighost-protocol"]').first(); await expect(card).toHaveAttribute('data-bare', ''); expect((await card.innerText()).match(/iGhost Protocol/g)).toHaveLength(1);
  const off = await page.locator('.pub-plate > img, .pub-plate > picture > img').evaluateAll((l) => l.filter((i) => { const a = i.getBoundingClientRect(), b = i.closest('.pub-plate')!.getBoundingClientRect(); return b.width > 0 && (Math.abs(a.left + a.right - b.left - b.right) > 4 || a.top < b.top - 1 || a.bottom > b.bottom + 1); }).map((i) => i.closest<HTMLElement>('.pub-card')?.dataset.slug));
  expect(off).toEqual([]);
  await open(page, '/product/ighost-protocol/');
  const text = page.locator('.p-top__text'), T = (await text.boundingBox())!; await expect(text).toHaveClass(/is-bare/); await expect(page.locator('.p-top img')).toHaveCount(0);
  for (const b of await text.locator('.btn:visible, .qty:visible').all()) { const r = (await b.boundingBox())!; expect(r.x).toBeGreaterThan(T.x); expect(r.x + r.width).toBeLessThan(T.x + T.width); }
  await expect(page.getByRole('table', { name: 'Functions' })).toBeVisible();
});
test('the viewfinder: its heat picture lies on the photo at every shape of stage, and its window stays on the device', async ({ page, isMobile }) => {
  /** The canvas against the photo as drawn in its img (object-fit: contain), and the window against the photo. */
  const fit = () => page.evaluate(() => {
    const img = document.querySelector<HTMLImageElement>('.pub-stage__main img')!, c = document.querySelector('.finder--pass canvas')!.getBoundingClientRect(), r = img.getBoundingClientRect(), k = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
    const w = img.naturalWidth * k, h = img.naturalHeight * k, x = r.left + (r.width - w) / 2, y = r.top + (r.height - h) / 2, win = document.querySelector('.finder__win')!.getBoundingClientRect();
    return { off: Math.max(Math.abs(c.left - x), Math.abs(c.top - y), Math.abs(c.width - w), Math.abs(c.height - h)), inside: win.left >= x - 1 && win.right <= x + w + 1 && win.top >= y - 1 && win.bottom <= y + h + 1 };
  });
  for (const [w, h] of isMobile ? [[412, 915], [360, 640]] : [[768, 1024], [1024, 768], [1366, 768], [1920, 1080]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const slug of ['truvision-1280-pro-max', '640-mini']) {
      await open(page, `/product/${slug}/`);
      await page.locator('.finder--pass canvas').waitFor({ state: 'attached' });
      expect((await fit()).off, `${slug} at ${w}x${h}`).toBeLessThan(1.5);
      if (isMobile) continue;
      // The mouse in the stage's far corners: the window still shows the device, not the empty ground around it.
      const s = (await page.locator('.pub-stage__main').boundingBox())!;
      for (const [fx, fy] of [[0.04, 0.06], [0.96, 0.94]]) { await page.mouse.move(s.x + s.width * fx, s.y + s.height * fy, { steps: 4 }); await page.waitForTimeout(800); expect((await fit()).inside, `${slug} at ${w}x${h}, mouse at ${fx} ${fy}`).toBe(true); }
    }
  }
});
test('the filter bar comes and goes with the header, never under it or apart from it @desktop', async ({ page }) => {
  await open(page, '/products/');
  await page.mouse.move(683, 400);
  for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 100); await page.waitForTimeout(40); }
  await page.waitForTimeout(700);
  const watch = () => page.evaluate(() => { (window as any).off = []; const tick = () => { const h = document.querySelector('.head')!.getBoundingClientRect(), c = document.querySelector('.pub-chips')!.getBoundingClientRect(); (window as any).off.push(Math.round(c.top - Math.max(0, h.bottom) - 12)); (window as any).raf = requestAnimationFrame(tick); }; tick(); });
  const worst = () => page.evaluate(() => { cancelAnimationFrame((window as any).raf); return Math.max(...(window as any).off.map(Math.abs)); });
  for (const d of [-100, 100, -300, 600]) {
    await watch();
    for (let i = 0; i < Math.abs(d) / 100; i++) { await page.mouse.wheel(0, Math.sign(d) * 100); await page.waitForTimeout(50); }
    await page.waitForTimeout(700);
    expect(await worst(), `wheel ${d}`).toBeLessThanOrEqual(3);
  }
  // An instant jump: the bar does not take its place under a header that is still leaving.
  await watch(); await page.evaluate(() => scrollTo({ top: document.querySelector('#oled-displays')!.getBoundingClientRect().top + scrollY, behavior: 'instant' })); await page.waitForTimeout(700);
  expect(await worst(), 'jump').toBeLessThanOrEqual(3);
});
test('cards side by side or one above the other never show the same photo; a series code over two variants is one cell @desktop', async ({ page }) => {
  await open(page, '/products/');
  const same = await page.locator('.pub-line .pub-grid').evaluateAll((grids) => grids.flatMap((g) => {
    const id = [...g.querySelectorAll('.pub-card')].map((c) => /\.(\w+)\.\d+\.\w+$/.exec(c.querySelector('img')?.getAttribute('src') ?? '')?.[1] ?? Math.random());
    return id.flatMap((x, n) => (x === id[n - 1] || x === id[n - 4] ? [`${g.closest('section')!.id} ${n}`] : []));
  }));
  expect(same).toEqual([]);
  await open(page, '/product/xga061/');
  const head = page.locator('.pub-table thead th');
  await expect(head).toHaveText(['Product series', 'OLP061XGC02', 'OLP061XGG02', 'OLP061XGC03']); await expect(head.nth(1)).toHaveAttribute('colspan', '2');
});
test.afterAll(async () => { await reset(); clearMail(); });
