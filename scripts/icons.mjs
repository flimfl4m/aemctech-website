// Logo files and the favicon set, from the traced mark. Run by hand: node scripts/icons.mjs
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const mark = (navy) => `<path fill="${navy}" d="M98 0v33.500L67.500 60.500zM110 36l15.500 3.500L111 69.500h-1z"/><path fill="#2080C0" d="M100 13.700L139 37l-1 1h-13l-13-3.500-12-5.200zM90 47h15.500l3.500 3.500-.5 3-4.500 2.200L94 59l-30 8.500 16-14z"/><path fill="#F8A800" d="M99 35h10v10H99z"/>`;
const icon = (pad, bg = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${64 - pad} ${-2.700 - pad} ${75 + 2 * pad} ${75 + 2 * pad}">${bg ? `<path fill="${bg}" d="M0-60h300v300H0z"/>` : ''}${mark('#0A1830')}</svg>`;
fs.mkdirSync(`${ROOT}/public/icons`, { recursive: true });
fs.writeFileSync(`${ROOT}/public/favicon.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="64 -2.700 75 75"><style>.n{fill:#0a1830}@media(prefers-color-scheme:dark){.n{fill:#eaf0ff}}</style>${mark('#0A1830').replace('fill="#0A1830"', 'class="n"')}</svg>`);
fs.writeFileSync(`${ROOT}/public/icons/mark.svg`, icon(0));
const png = (s, size) => sharp(Buffer.from(s), { density: 600 }).resize(size, size).png().toBuffer();
for (const [f, n] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]]) fs.writeFileSync(`${ROOT}/public/icons/${f}.png`, await png(icon(14, '#ffffff'), n));
const sizes = [16, 32, 48], imgs = await Promise.all(sizes.map((n) => png(icon(1), n)));
const dir = Buffer.alloc(6 + 16 * sizes.length); dir.writeUInt16LE(1, 2); dir.writeUInt16LE(sizes.length, 4);
let off = dir.length;
sizes.forEach((n, i) => { const o = 6 + i * 16; dir[o] = n; dir[o + 1] = n; dir.writeUInt16LE(1, o + 4); dir.writeUInt16LE(32, o + 6); dir.writeUInt32LE(imgs[i].length, o + 8); dir.writeUInt32LE(off, o + 12); off += imgs[i].length; });
fs.writeFileSync(`${ROOT}/public/favicon.ico`, Buffer.concat([dir, ...imgs]));
