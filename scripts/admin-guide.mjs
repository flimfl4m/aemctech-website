// npm run admin-guide: the pictures in docs/ADMIN-GUIDE.md, from a fresh local database. Needs the preview. The database is reset before and after.
import fs from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { BASE, DIST, ROOT, call, clearMail, reset } from '../tests/api/client.mjs';

const OUT = `${ROOT}/docs/admin-guide`;
fs.mkdirSync(OUT, { recursive: true });
await reset(); clearMail();
const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1280, height: 860 } });
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/401/.test(m.text())) console.log(m.text()); });
page.on('pageerror', (e) => console.log(String(e)));
const shot = async (n) => { await page.waitForLoadState('networkidle'); await page.waitForTimeout(300); await sharp(await page.screenshot()).webp({ quality: 86 }).toFile(`${OUT}/${n}.webp`); };
const who = { consent: '1', _elapsed: 9000, email: 'customer@example.com' };
await call('/api/order.php', { json: { ...who, name: 'Sample Customer', phone: '602 555 0100', country: 'US', address1: '1 Example Street', city: 'Phoenix', region: 'AZ', postal_code: '85022', items: [{ slug: '640-mini', qty: 2 }] } });
await call('/api/enquiry.php', { json: { ...who, form: 'quote', name: 'Sample Customer', product: 'fhd120', message: 'This is a sample enquiry for the guide.' } });
await page.goto(`${BASE}/admin/`); await page.getByLabel('Setup token').waitFor(); await shot('01-setup');
await page.getByLabel('Setup token').fill(fs.readFileSync(`${DIST}/private/state/setup-token.txt`, 'utf8').trim());
await page.getByLabel('Your name').fill('Sample Owner'); await page.getByLabel('Email').fill('owner@example.com'); await page.getByLabel('Password').fill('a-long-sample-password'); await page.getByRole('button', { name: 'Create the owner account' }).click();
await page.getByRole('heading', { name: 'Dashboard' }).waitFor(); await shot('02-dashboard');
const at = async (h, n) => { await page.goto(`${BASE}/admin/#${h}`); await shot(n); };
await page.goto(`${BASE}/admin/#/products`); await page.getByRole('link', { name: 'TruVision 640 PRO', exact: true }).waitFor(); await shot('03-products');
await page.getByRole('link', { name: 'irARM 640-Mini', exact: true }).click(); await page.getByRole('tab', { name: 'Price' }).waitFor(); await shot('04-product');
for (const [t, n] of [['Price', '05-price'], ['Specifications', '06-specifications'], ['Media', '07-media'], ['Documents', '08-documents']]) { await page.getByRole('tab', { name: t }).click(); await shot(n); }
await at('/lines', '09-lines'); await at('/news/1', '10-news'); await at('/orders/1', '11-order'); await at('/enquiries/1', '12-enquiry'); await at('/users', '13-users');
await b.close(); await reset(); clearMail();
console.log(`${fs.readdirSync(OUT).length} pictures in docs/admin-guide`);
