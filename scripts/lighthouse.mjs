// npm run lighthouse [-- mobile|desktop [name,name]]: eight pages, the median of three runs, against the preview. Reports in qa/lighthouse/.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = `${ROOT}/qa/lighthouse`, BASE = process.env.BASE ?? 'http://127.0.0.1:4540';
const PAGES = { home: '/', products: '/products/', priced: '/product/640-mini/', oled: '/product/fhd120/', note: '/oled-displays/', engineering: '/engineering/', about: '/about-us/', contact: '/contact-us/' };
const modes = process.argv[2] && process.argv[2] !== 'both' ? [process.argv[2]] : ['mobile', 'desktop'], names = process.argv[3]?.split(',') ?? Object.keys(PAGES);
fs.mkdirSync(OUT, { recursive: true });
const rows = [];
for (const mode of modes) for (const n of names) {
  const runs = [];
  for (let i = 0; i < 3; i++) {
    const f = `${OUT}/${n}-${mode}-${i}.json`;
    spawnSync('npx', ['lighthouse', BASE + PAGES[n], '--quiet', '--output=json', `--output-path=${f}`, '--only-categories=performance,accessibility,best-practices,seo', '--chrome-flags=--headless=new --no-sandbox', ...(mode === 'desktop' ? ['--preset=desktop'] : [])], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, CHROME_PATH: chromium.executablePath() } });
    runs.push(JSON.parse(fs.readFileSync(f, 'utf8')));
  }
  runs.sort((a, b) => a.categories.performance.score - b.categories.performance.score);
  const m = runs[1], s = Object.values(m.categories).map((c) => Math.round(c.score * 100));
  const row = [n, mode, ...s, m.audits['largest-contentful-paint'].displayValue, m.audits['total-blocking-time'].displayValue, m.audits['cumulative-layout-shift'].displayValue];
  rows.push(row); console.log(row.join('  '));
  for (const c of Object.values(m.categories)) if (c.id !== 'performance' && c.score < 1) for (const r of c.auditRefs) { const a = m.audits[r.id]; if (r.weight && a.score !== null && a.score < 1) console.log(`   ${c.id}: ${a.id}`); }
}
fs.writeFileSync(`${OUT}/summary-${modes.join('-')}.md`, `| Page | Mode | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |\n${rows.map((r) => `| ${r.join(' | ')} |`).join('\n')}\n`);
