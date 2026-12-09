// Every page file is loaded on every page (src/entry-client.tsx), so a short class name in one of them styles whatever else carries it.
// Each rule of a page file may only reach the pages that file is for, apart from the parts that are shared on purpose.
import fs from 'node:fs';
import { expect, open, test } from './base';

const POSTS = /^\/(aemc-technologies-|thermal-cores-and-)/;
const FILES: Record<string, { own: RegExp; shared?: RegExp }> = {
  home: { own: /^\/$/ },
  // Product cards close the notes, the video player sits in posts, and cut-out pictures are drawn the same way everywhere.
  published: { own: /^\/products?\//, shared: /^(:root|\.pub-(card|grid|plate|video)|\.vid|\[data-kind)/ },
  pages: { own: /^\/(about-us|engineering|markets|oled-displays|flcos-displays|next-level-media-processors)\// },
  news: { own: new RegExp(`^/news/|${POSTS.source}`) },
  plain: { own: /^\/(contact-us|cart|checkout|404|privacy-policy|terms)\// },
};
const PAGES = ['/', '/about-us/', '/engineering/', '/markets/', '/oled-displays/', '/flcos-displays/', '/next-level-media-processors/', '/news/', '/contact-us/', '/cart/', '/checkout/', '/404/',
  '/products/', '/product/640-mini/', '/product/truvision-640/', '/product/xga061/', '/product/erg1045-the-ultimate-thermal-isp-and-ai-processor/', '/product/ighost-protocol/', '/aemc-technologies-to-exhibit-at-product-development-expo-2026/'];
const SOURCE = Object.fromEntries(Object.keys(FILES).map((f) => [f, fs.readFileSync(`src/styles/${f}.css`, 'utf8')]));

test('a page file styles only its own pages @desktop', async ({ page }) => {
  test.setTimeout(180_000);
  const leaks: string[] = [];
  for (const path of PAGES) {
    await open(page, path);
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 20)); } });
    const others = Object.entries(FILES).filter(([, f]) => !f.own.test(path));
    const found = await page.evaluate((files) => {
      const out: string[] = [];
      // Nested rules come back from the browser relative to their parent ('& .x'); this writes each one out in full.
      const walk = (rules: CSSRuleList, parent: string | null, file: string) => { for (const r of Array.from(rules)) {
        if (r instanceof CSSStyleRule) {
          const self = parent ? (r.selectorText.includes('&') ? r.selectorText.replaceAll('&', `:is(${parent})`) : `:is(${parent}) ${r.selectorText}`) : r.selectorText;
          const test = self.replace(/::?(before|after|placeholder|marker|selection|backdrop|-webkit-[\w-]+)\b/g, '').replace(/:(hover|focus-visible|focus-within|focus|active)\b/g, '') || '*';
          let hit: Element | undefined; try { hit = Array.from(document.querySelectorAll(test)).find((e) => !e.closest('header, footer, .dock')); } catch { /* a selector this browser cannot query */ }
          if (hit && r.style.length) out.push(`${file}|${r.selectorText}|${hit.tagName.toLowerCase()}.${Array.from(hit.classList).join('.')}`);
          walk(r.cssRules, self, file);
        } else if ('cssRules' in r) walk((r as CSSGroupingRule).cssRules, parent, file);
      } };
      for (const [file, text] of files) { const s = new CSSStyleSheet(); s.replaceSync(text); walk(s.cssRules, null, file); }
      return out;
    }, others.map(([f]) => [f, SOURCE[f]] as [string, string]));
    for (const line of found) { const [file, sel, el] = line.split('|'); if (!FILES[file].shared?.test(sel.trim())) leaks.push(`${file}.css "${sel}" reaches ${el} on ${path}`); }
  }
  expect(leaks, leaks.join('\n')).toEqual([]);
});
