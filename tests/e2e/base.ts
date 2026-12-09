// Every test fails on a console error or warning, an uncaught error, a failed request or a CSP violation.
import { test as base, expect, type Page } from '@playwright/test';

/** Messages about the machine (no GPU here), not about the site. */
const MACHINE = /GPU stall due to ReadPixels|Automatic fallback to software WebGL|GL Driver Message|WEBGL_debug_renderer_info|Failed to create WebGL context|software WebGL/i;
export const test = base.extend<{ allow: RegExp[]; watch: void }>({
  allow: async ({}, use) => { await use([]); },
  watch: [async ({ page, allow }, use) => {
    const bad: string[] = [];
    const add = (s: string) => { if (!MACHINE.test(s) && !allow.some((r) => r.test(s))) bad.push(s); };
    const on = (p: Page) => {
      p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) add(`console: ${m.text()} ${m.location().url}`); });
      p.on('pageerror', (e) => add(`error: ${e}`));
      p.on('requestfailed', (r) => { if (!/ABORTED|cancelled|canceled/i.test(r.failure()?.errorText ?? '')) add(`request: ${r.url()} ${r.failure()?.errorText}`); });
      p.on('response', (r) => { if (r.status() >= 400) add(`response: ${r.status()} ${r.url()}`); });
      p.on('dialog', (d) => { add(`dialog: ${d.message()}`); d.dismiss(); });
    };
    on(page);
    await use();
    expect(bad).toEqual([]);
  }, { auto: true }],
});
export { expect };
export const live = (page: Page) => page.waitForSelector('html[data-app=live]');
export const open = async (page: Page, path: string) => { await page.goto(path); await live(page); };
/** Full layout, everything revealed, animations finished: what axe looks at. */
export const rest = async (page: Page) => {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.6) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); }
    scrollTo({ top: 0, behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 300));
    document.getAnimations().forEach((a) => { try { a.finish(); } catch { a.cancel(); } });
  });
};
