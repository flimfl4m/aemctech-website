// npm run check:contrast: every text and ground pair of the palette, from src/styles/tokens.css. Text needs 4.5, edges and large type 3.
import fs from 'node:fs';
import path from 'node:path';

const css = fs.readFileSync(path.resolve(import.meta.dirname, '../src/styles/tokens.css'), 'utf8');
const c = Object.fromEntries([...css.matchAll(/--color-([a-z-]+): (#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
Object.assign(c, { 'text on blueprint': '#d3ddf6', 'accent on blueprint': '#8fb2ff' });
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(c[a]), lum(c[b])].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const pairs = [];
for (const g of ['paper', 'sheet', 'vellum']) for (const t of ['ink', 'body', 'graphite', 'blue-deep', 'alert']) pairs.push([t, g, 4.5]);
for (const g of ['blueprint', 'navy']) for (const t of ['chalk', 'chalk-dim', 'text on blueprint', 'accent on blueprint', 'amber', 'cyan']) pairs.push([t, g, 4.5]);
pairs.push(['sheet', 'blue-deep', 4.5], ['ink', 'amber', 4.5], ['ok', 'sheet', 4.5], ['blue', 'paper', 3], ['blue', 'sheet', 3]);
// The night, at its deepest and in the middle of its pool of light; the light set at its darkest; the dark set at its lightest; the heat trace at its hottest (src/motion/heat.ts).
Object.assign(c, { 'night lead': '#dbe4fa', 'night body': '#c9d5f2', 'night small': '#a9b8da', 'night pool': '#23407f', 'set low': '#d6dfeb', 'dark set': '#2a478c', 'heat trace': '#8e3492', 'field': '#f1f4f9', 'night field': '#182035', 'night error': '#ffb4ae', 'night edge': '#6d7fb5', 'primary hover': '#1f4dc4', 'primary press': '#1a43ad', 'second on light': '#e4e7ec', 'second on night': '#3b548d', 'done': '#dff2e9', 'fail': '#7d1e1b', 'fail ground': '#fdeeed', 'field edge': '#7c8ba6' });
for (const g of ['night', 'night pool']) for (const t of ['sheet', 'night lead', 'night body', 'night small', 'sky']) pairs.push([t, g, 4.5]);
for (const t of ['ink', 'body', 'link-set']) pairs.push([t, 'set low', 4.5]);
pairs.push(['sheet', 'dark set', 4.5], ['night lead', 'dark set', 4.5], ['sheet', 'heat trace', 4.5], ['night lead', 'heat trace', 4.5], ['ink', 'field', 4.5], ['sheet', 'night field', 4.5], ['night error', 'night', 4.5], ['night edge', 'night', 3], ['sheet', 'primary hover', 4.5], ['sheet', 'primary press', 4.5], ['ink', 'second on light', 4.5], ['sheet', 'second on night', 4.5], ['ink', 'done', 4.5], ['fail', 'fail ground', 4.5], ['field edge', 'paper', 3], ['field edge', 'sheet', 3], ['field edge', 'field', 3]);
// The processor's diagram at night: a block, and the block in focus.
Object.assign(c, { 'soc block': '#1e2b4c', 'soc block in focus': '#322e2a' });
for (const g of ['soc block', 'soc block in focus']) for (const t of ['sheet', 'night body', 'amber']) pairs.push([t, g, 4.5]);
const bad = pairs.filter(([a, b, n]) => ratio(a, b) < n);
for (const [a, b, n] of bad) console.log(`FAIL ${a} on ${b}: ${ratio(a, b).toFixed(2)}, needs ${n}`);
console.log(`check:contrast: ${pairs.length} pairs, ${bad.length} too weak`);
process.exit(bad.length ? 1 : 0);
