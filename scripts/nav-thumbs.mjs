// node scripts/nav-thumbs.mjs: the small pictures beside the product lines in the header's panel, cut from the owner's catalog photos into src/assets/img/lines/.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..'), FROM = `${ROOT}/public/assets/catalog`, TO = `${ROOT}/src/assets/img/lines`, W = 144, H = 108;
// line: [folder, start of the file name, cover = the photo has its own ground and fills the plate, crop in fractions]
const PICS = {
  'thermal-cores': ['truvision-640-pro', 'truvision-core-new-design-5'], 'thermal-scopes': ['640-mini', 'mini-640-thermal-scope-frontview'],
  'media-processors': ['erg1045-the-ultimate-thermal-isp-and-ai-processor', 'erglon', false, [0, 0, 1, 0.72]], 'oled-displays': ['xga061', 'view-1'],
  'flcos-displays': ['quad-vga-flcd-module', '2.'], components: ['leds-for-lighting', '1.', true],
};
fs.mkdirSync(TO, { recursive: true });
for (const [line, [dir, start, cover, crop]] of Object.entries(PICS)) {
  const f = fs.readdirSync(`${FROM}/${dir}`).find((x) => x.startsWith(start) && /\.\d{3}\.webp$/.test(x));
  let im = sharp(`${FROM}/${dir}/${f}`);
  if (crop) { const m = await im.metadata(); im = sharp(await im.extract({ left: 0, top: 0, width: Math.round(m.width * crop[2]), height: Math.round(m.height * crop[3]) }).png().toBuffer()); }
  if (!cover) im = sharp(await im.png().toBuffer()).trim({ threshold: 12 });
  const out = await im.toBuffer();
  await (cover ? sharp(out).resize(W, H, { fit: 'cover' }) : sharp(out).resize(W - 24, H - 18, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: (await sharp(out).metadata()).hasAlpha ? 0 : 1 } }).extend({ left: 12, right: 12, top: 9, bottom: 9, background: { r: 255, g: 255, b: 255, alpha: (await sharp(out).metadata()).hasAlpha ? 0 : 1 } })).webp({ quality: 78 }).toFile(`${TO}/${line}.webp`);
}
