// npm run check:api: eleven groups, against `npm run preview`, with a fresh database. Local only.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import sharp from 'sharp';
import { Admin, BASE, DIST, OWNER, call, clearMail, mails, read, reset, setup, sql } from './client.mjs';

let n = 0; const bad = [];
const ok = (c, name, got) => { n++; if (!c) { bad.push(name); console.log(`  FAIL ${name}${got === undefined ? '' : `: ${typeof got === 'string' ? got.slice(0, 300) : JSON.stringify(got)?.slice(0, 300)}`}`); } };
const is = (r, status, name) => ok(r.status === status, `${name} → ${status}`, `${r.status} ${r.text.slice(0, 200)}`);
const count = (t) => +sql(`SELECT COUNT(*) FROM ${t}`), noLimit = () => sql('DELETE FROM rate_limits');
const ENQ = '/api/enquiry.php', ORD = '/api/order.php';
const contact = { form: 'contact', name: 'Ana Pérez', email: 'ana@example.com', phone: '602 555 0100', topic: 'engineering', message: 'Hello, this is a test message. ✓', consent: '1', page: '/contact-us/', _elapsed: 9000 };
const quote = { form: 'quote', name: 'Ana Pérez', email: 'ana@example.com', product: '640-mini', message: 'Please quote for ten units.', consent: '1', _elapsed: 9000 };
const buyer = { name: 'Ben Buyer', email: 'ben@example.com', phone: '602 555 0101', company: '', country: 'US', address1: '1 Test St', address2: '', city: 'Phoenix', region: 'AZ', postal_code: '85022', notes: '', consent: '1', _elapsed: 9000 };
const price = (slug) => +sql(`SELECT COALESCE(sale_price_cents, price_cents) FROM products WHERE slug = '${slug}'`);
const group = (t) => console.log(t);

await reset(); clearMail();

group('1 health');
{
  const r = await call('/api/health.php');
  is(r, 200, 'health'); ok(JSON.stringify(Object.keys(r.j)) === '["ok","php","db"]' && r.j.ok === true && r.j.db === true, 'health body', r.j);
  // A side-by-side copy (AEMC_NAME set) shares the database server with the others: it must not be stopped from here.
  if (process.env.AEMC_NAME) console.log('  (the part without a database is skipped in a copy)');
  else {
    execFileSync('docker', ['pause', 'aemc-db']);
    execFileSync('docker', ['unpause', 'aemc-db']);
    execFileSync('docker', ['stop', '-t', '5', 'aemc-db'], { stdio: 'ignore' });
    const d = await call('/api/health.php'); is(d, 500, 'health without a database'); ok(d.j?.ok === false && d.j?.db === false && Object.keys(d.j).length === 3, 'health body without a database', d.text);
    is(await call('/api/catalog.php'), 500, 'catalog without a database');
    execFileSync('docker', ['start', 'aemc-db'], { stdio: 'ignore' });
    for (let i = 0; i < 60; i++) { if ((await call('/api/health.php')).status === 200) break; await new Promise((f) => setTimeout(f, 500)); }
    is(await call('/api/health.php'), 200, 'health again');
  }
}

group('2 enquiry');
{
  const g = await call(ENQ); is(g, 405, 'GET enquiry'); ok(g.headers.get('allow') === 'POST', 'Allow header');
  const enc = (o) => new URLSearchParams(Object.entries(o).map(([k, v]) => [k, String(v)]));
  const multi = (o) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, String(v)); return f; };
  for (const [name, body] of [['contact', contact], ['quote', quote]]) for (const [how, o] of [['json', { json: body }], ['urlencoded', { form: enc(body) }], ['multipart', { form: multi(body) }]]) {
    noLimit(); clearMail(); const before = count('enquiries');
    is(await call(ENQ, o), 200, `${name} ${how}`);
    ok(count('enquiries') === before + 1, `${name} ${how} stored`);
    const m = mails(); ok(m.length === 1, `${name} ${how} one mail`, m.length);
    if (m[0]) { const h = m[0].headers; ok(h.to === 'test@example.com' && h.from === '"AEMC Technologies" <website@aemctech.com>' && h['reply-to'] === 'Ana Pérez <ana@example.com>' && h.subject === (name === 'contact' ? '[AEMC] Contact form: Engineering — Ana Pérez' : '[AEMC] Quote request: irARM 640-Mini — Ana Pérez'), `${name} ${how} mail headers`, h); ok(m[0].body.includes(body.message), `${name} mail body`, m[0].body); }
  }
  for (const [b, fields] of [[contact, ['name', 'email', 'topic', 'message', 'consent']], [quote, ['name', 'email', 'product', 'message', 'consent']]]) for (const f of fields) { const r = await call(ENQ, { json: { ...b, [f]: '' } }); is(r, 422, `${b.form} without ${f}`); ok(r.j?.errors?.[f], `${b.form} names ${f}`, r.j); }
  noLimit(); clearMail(); let before = count('enquiries');
  const hp = await call(ENQ, { json: { ...contact, website: 'x' } }); is(hp, 200, 'honeypot'); ok(count('enquiries') === before && !mails().length, 'honeypot stores nothing');
  const fast = await call(ENQ, { json: { ...contact, _elapsed: 500 } }); is(fast, 422, 'too fast'); ok(fast.j?.errors?._elapsed === 'too_fast', 'too_fast code');
  is(await call(ENQ, { json: { ...contact, name: 'Eve\r\nBcc: x@example.com' } }), 422, 'header injection in the name');
  is(await call(ENQ, { json: { ...contact, email: 'eve@example.com\r\nBcc: x@example.com' } }), 422, 'header injection in the email');
  is(await call(ENQ, { json: contact, headers: { Origin: 'https://evil.example' } }), 403, 'foreign origin');
  is(await call(ENQ, { json: { ...contact, message: 'x'.repeat(70000) } }), 413, 'oversized body');
  noLimit(); before = count('enquiries'); let last;
  for (let i = 0; i < 9; i++) { last = await call(ENQ, { json: contact, headers: { Origin: BASE } }); if (i === 7) is(last, 200, '8th post'); }
  is(last, 429, '9th post in 15 minutes'); ok(count('enquiries') === before + 8, 'eight stored');
}

group('3 dry run');
{
  noLimit(); clearMail(); const before = count('enquiries');
  const f = { path: '/api/enquiry.php', fields: { form: 'contact', name: 'Deploy check', email: 'deploy-check@example.invalid', phone: '602 555 0100', topic: 'other', consent: '1', message: 'Automated test after a deploy (dry run): not a real enquiry.' } };
  const r = await call(`${f.path}?dry_run=1`, { json: { ...f.fields, dry_run: true }, headers: { 'X-Rebuildly-Dry-Run': '1' } });
  is(r, 200, "Deploy's request"); ok(r.text === '{"ok":true,"dry_run":true}', 'dry run body', r.text);
  ok(count('enquiries') === before && !mails().length && count('rate_limits') === 0, 'dry run leaves nothing');
  is(await call(`${f.path}?dry_run=1`, { json: { ...f.fields, name: '' }, headers: { 'X-Rebuildly-Dry-Run': '1' } }), 422, 'dry run still validates');
  const no = await call(`${f.path}?dry_run=1`, { json: contact }); ok(no.status === 200 && !no.j.dry_run && count('enquiries') === before + 1, 'the query alone is a normal request', no.text);
}

group('4 order');
{
  noLimit(); clearMail();
  const a = price('640-mini'), b = price('ighost-protocol'), sum = 2 * a + b, items = [{ slug: '640-mini', qty: 2 }, { slug: 'ighost-protocol', qty: 1 }];
  const r = await call(ORD, { json: { ...buyer, items, expected_subtotal_cents: sum } });
  is(r, 200, 'order'); ok(/^AEMC-[A-HJ-NP-Z2-9]{8}$/.test(r.j?.number) && r.j.subtotal_cents === sum && r.j.items.length === 2, 'order answer', r.j);
  ok(sql(`SELECT CONCAT(name, '|', unit_price_cents, '|', quantity, '|', line_total_cents) FROM order_items ORDER BY id`) === `irARM 640-Mini|${a}|2|${2 * a}\niGhost Protocol|${b}|1|${b}`, 'copied lines', sql('SELECT * FROM order_items'));
  const m = mails(); ok(m.length === 2 && m[0].headers.to === 'test@example.com' && m[0].headers.subject.startsWith(`[AEMC] Order request ${r.j?.number}`) && m[1].headers.to === 'ben@example.com' && m[1].headers['reply-to'] === 'test@example.com' && m[1].body.includes('Nothing is charged now'), 'two mails', m.map((x) => x.headers));
  const before = count('orders');
  const low = await call(ORD, { json: { ...buyer, items, expected_subtotal_cents: 100 } }); is(low, 409, 'lower subtotal'); ok(low.j?.error === 'price_changed' && low.j.subtotal_cents === sum, 'price_changed body', low.j);
  const un = sql("SELECT slug FROM products WHERE price_cents IS NULL LIMIT 1");
  for (const [name, slug, pre, post] of [['unpriced', un], ['unknown', 'no-such-thing'], ['draft', '640-mini', "UPDATE products SET status='draft' WHERE slug='640-mini'", "UPDATE products SET status='published' WHERE slug='640-mini'"], ['trashed', '640-mini', "UPDATE products SET deleted_at=NOW() WHERE slug='640-mini'", "UPDATE products SET deleted_at=NULL WHERE slug='640-mini'"]]) {
    noLimit(); if (pre) sql(pre); const x = await call(ORD, { json: { ...buyer, items: [{ slug, qty: 1 }] } }); if (post) sql(post); is(x, 409, `${name} product`); ok(x.j?.error === 'unavailable' && x.j.slugs[0] === slug, `${name} named`, x.j);
  }
  noLimit(); for (const qty of [0, 21, '2; DROP', -1, 1.5]) is(await call(ORD, { json: { ...buyer, items: [{ slug: '640-mini', qty }] } }), 422, `quantity ${qty}`);
  is(await call(ORD, { json: { ...buyer, items: [] } }), 422, 'empty cart');
  for (const f of ['name', 'email', 'phone', 'country', 'address1', 'city', 'region', 'postal_code', 'consent']) is(await call(ORD, { json: { ...buyer, items, [f]: '' } }), 422, `order without ${f}`);
  is(await call(ORD, { json: { ...buyer, items, country: 'ZZ' } }), 422, 'unknown country');
  ok(count('orders') === before, 'no row from a refused order');
  const sale = sql('SELECT slug FROM products WHERE sale_price_cents IS NOT NULL LIMIT 1');
  if (sale) { noLimit(); const x = await call(ORD, { json: { ...buyer, items: [{ slug: sale, qty: 1 }] } }); ok(x.status === 200 && x.j.subtotal_cents === +sql(`SELECT sale_price_cents FROM products WHERE slug='${sale}'`), 'the sale price is used', x.j); } else ok(false, 'a seeded product on sale');
}

group('5 read endpoints');
{
  const c = await call('/api/catalog.php'); is(c, 200, 'catalog'); ok(c.j.categories.length >= 6 && c.j.prices['640-mini'].price > 0, 'catalog body');
  const tag = c.headers.get('etag'); is(await call('/api/catalog.php', { headers: { 'If-None-Match': tag } }), 304, 'ETag');
  is(await call('/api/product.php?slug=640-mini'), 200, 'product'); is(await call('/api/product.php?slug=nope'), 404, 'unknown product'); is(await call('/api/product.php?slug=..%2Fx'), 400, 'bad slug'); is(await call('/api/news.php?slug=A%20b'), 400, 'bad post slug'); is(await call('/api/news.php?slug=nope'), 404, 'unknown post');
  ok((await call('/api/news.php')).j.latest.length === 3, 'news list');
  for (const s of ["status='draft'", 'deleted_at=NOW()']) { sql(`UPDATE products SET ${s} WHERE slug='fhd120'`); sql(`UPDATE posts SET ${s} WHERE slug='thermal-cores-and-ai-vision-for-dominance'`); is(await call('/api/product.php?slug=fhd120'), 404, `product with ${s}`); is(await call('/api/news.php?slug=thermal-cores-and-ai-vision-for-dominance'), 404, `post with ${s}`); sql("UPDATE products SET status='published', deleted_at=NULL WHERE slug='fhd120'"); sql("UPDATE posts SET status='published', deleted_at=NULL WHERE slug='thermal-cores-and-ai-vision-for-dominance'"); }
}

group('6 admin access');
noLimit();
const { a: own, r: first, token } = await setup();
const ed = new Admin();
{
  is(first, 200, 'setup'); ok(read('private/state/setup-token.txt') === null, 'the token file is gone');
  is(await new Admin().post('setup.php', { token, ...OWNER, email: 'x@example.com' }), 409, 'setup again');
  for (const f of ['dashboard', 'products', 'categories', 'posts', 'orders', 'enquiries', 'subscribers', 'users', 'settings', 'audit', 'documents']) is(await new Admin().get(`${f}.php`), 401, `${f} without a cookie`);
  is(await own.get('dashboard.php'), 200, 'dashboard'); ok((await own.get('dashboard.php')).j.publisher.available === true, 'publishing available');
  is(await own.post('publish.php', {}, { 'X-CSRF-Token': 'f'.repeat(64) }), 403, 'wrong CSRF token');
  is(await call('/api/admin/publish.php', { json: {}, headers: { Cookie: own.cookie, 'X-CSRF-Token': own.csrf } }), 403, 'missing Origin');
  is(await own.post('publish.php', {}, { Origin: 'https://evil.example' }), 403, 'foreign Origin');
  is(await own.post('publish.php', {}), 200, 'republish');
  is(await own.post('users.php', { action: 'add', name: 'Ed Itor', email: 'ed@example.com', password: 'short', role: 'editor' }), 422, 'short password');
  is(await own.post('users.php', { action: 'add', name: 'Ed Itor', email: 'ed@example.com', password: 'temporary-pass-1', role: 'editor' }), 200, 'add an editor');
  is(await ed.post('session.php', { action: 'login', email: 'ed@example.com', password: 'temporary-pass-1' }), 200, 'editor signs in');
  is(await ed.get('products.php'), 403, 'must change the password first');
  is(await ed.post('password.php', { action: 'change', current: 'temporary-pass-1', password: 'editors-own-password' }), 200, 'editor changes it');
  is(await ed.get('products.php'), 200, 'editor lists products');
  for (const f of ['users', 'settings', 'subscribers']) is(await ed.get(`${f}.php`), 403, `editor opens ${f}`);
  const me = first.j.user.id;
  is(await own.post('users.php', { action: 'update', id: me, role: 'editor' }), 409, 'last owner demoted'); is(await own.post('users.php', { action: 'update', id: me, role: 'owner', disabled: 1 }), 409, 'disable yourself');
  noLimit(); let r; for (let i = 0; i < 6; i++) { r = await new Admin().post('session.php', { action: 'login', email: 'ed@example.com', password: 'wrong-wrong-wrong' }); if (i === 4) is(r, 401, '5th wrong password'); }
  is(r, 429, '6th wrong password'); is(await new Admin().post('session.php', { action: 'login', email: 'ed@example.com', password: 'editors-own-password' }), 429, 'locked even with the right one'); is(await new Admin().post('session.php', { action: 'login', email: 'nobody@example.com', password: 'wrong-wrong-wrong' }), 401, 'unknown address, same answer');
  noLimit(); clearMail();
  is(await call('/api/admin/password.php', { json: { action: 'forgot', email: 'nobody@example.com' }, headers: { Origin: BASE } }), 200, 'forgot, unknown'); ok(mails().length === 0, 'no mail for an unknown address');
  is(await call('/api/admin/password.php', { json: { action: 'forgot', email: 'ed@example.com' }, headers: { Origin: BASE } }), 200, 'forgot'); const t = /#\/reset\/([0-9a-f]{64})/.exec(mails()[0]?.body ?? '')?.[1]; ok(t && mails()[0].headers.to === 'ed@example.com', 'reset mail');
  const use = (password) => call('/api/admin/password.php', { json: { action: 'reset', token: t, password }, headers: { Origin: BASE } });
  is(await use('another-long-password'), 200, 'reset'); is(await use('yet-another-password'), 410, 'the link works once'); is(await ed.get('products.php'), 401, 'a reset ends the sessions');
  is(await ed.post('session.php', { action: 'login', email: 'ed@example.com', password: 'another-long-password' }), 200, 'sign in with the new one');
  sql("UPDATE admin_sessions s JOIN admin_users u ON u.id=s.user_id SET s.last_seen_at = NOW() - INTERVAL 31 MINUTE WHERE u.email='ed@example.com'"); is(await ed.get('products.php'), 401, 'idle for 31 minutes');
  await ed.post('session.php', { action: 'login', email: 'ed@example.com', password: 'another-long-password' }); sql("UPDATE admin_sessions s JOIN admin_users u ON u.id=s.user_id SET s.expires_at = NOW() - INTERVAL 1 MINUTE WHERE u.email='ed@example.com'"); is(await ed.get('products.php'), 401, 'past 12 hours');
  await ed.post('session.php', { action: 'login', email: 'ed@example.com', password: 'another-long-password' });
}

group('7 life cycle');
const cat = +sql("SELECT id FROM categories WHERE slug='thermal-scopes'");
const base = { action: 'save', name: 'Test Scope', slug: 'test-scope', sku: 'TS-1', summary: 'A test product.', description_md: 'Some **text**.', category_id: cat, highlights: ['One'], specs: [{ title: 'G', rows: [{ label: 'Detector', value: '1 × 1', key: 'detector' }] }], spec_tables: [], related: [], price_cents: null, sale_price_cents: null, video_url: '', fov_h: null, fov_v: null };
let pid;
{
  let r = await ed.post('products.php', base); is(r, 200, 'create a draft'); pid = r.j?.id; let rev = r.j?.product.revision;
  const F = 'product/test-scope/index.html', U = '/api/product.php?slug=test-scope';
  ok(read(F) === null, 'a draft has no page'); is(await call(U), 404, 'a draft is not public');
  r = await ed.post('products.php', { ...base, id: pid, revision: rev, publish: 1 }); is(r, 200, 'publish'); rev = r.j?.product.revision;
  let h = read(F) ?? ''; ok(/<title>Test Scope[^<]*AEMC Technologies<\/title>/.test(h) && h.includes('<link rel="canonical" href="https://aemctech.com/product/test-scope/">') && h.includes('"@type":"Product"') && !h.includes('"Offer"') && h.includes('id="page-data"'), 'the page', h.slice(0, 400));
  ok(read('products/index.html').includes('/product/test-scope/') && read('sitemap-products.xml').includes('/product/test-scope/'), 'listed in the catalogue and the sitemap');
  is(await ed.post('products.php', { ...base, id: pid, revision: rev - 1 }), 409, 'a stale revision');
  r = await ed.post('products.php', { ...base, id: pid, revision: rev, price_cents: 123456 }); rev = r.j?.product.revision; h = read(F);
  ok(h.includes('$1,234.56') && h.includes('"Offer"') && h.includes('1234.56') && read('products/index.html').includes('$1,234.56'), 'the price shows everywhere');
  noLimit(); const items = [{ slug: 'test-scope', qty: 1 }]; is(await call(ORD, { json: { ...buyer, items, expected_subtotal_cents: 123456 } }), 200, 'it can be ordered');
  r = await ed.post('products.php', { ...base, id: pid, revision: rev, price_cents: 200000, sale_price_cents: 300000 }); is(r, 422, 'a sale price above the price');
  r = await ed.post('products.php', { ...base, id: pid, revision: rev, price_cents: 200000 }); rev = r.j?.product.revision; const old = await call(ORD, { json: { ...buyer, items, expected_subtotal_cents: 123456 } }); ok(old.status === 409 && old.j.error === 'price_changed', 'an old cart after a price change', old.text);
  r = await ed.post('products.php', { ...base, id: pid, revision: rev, slug: 'test-scope-b' }); ok(read(F) === null && read('product/test-scope-b/index.html') && (await call(U)).j?.redirect === 'test-scope-b', 'a new slug keeps the old address working', (await call(U)).text);
  await ed.post('products.php', { ...base, id: pid, revision: r.j?.product.revision });
  is(await ed.post('products.php', { action: 'trash', id: pid }), 200, 'trash'); ok(!fs.existsSync(`${DIST}/product/test-scope`), 'the folder is gone'); is(await call(U), 404, 'the API says 404'); ok(!read('products/index.html').includes('/product/test-scope/'), 'out of the catalogue');
  is(await ed.post('products.php', { action: 'delete', id: pid }), 403, 'an editor cannot delete for good');
  await ed.post('products.php', { action: 'restore', id: pid }); ok(read(F) !== null, 'restored'); is(await call(U), 200, 'public again');
  r = await ed.post('products.php', { action: 'duplicate', id: pid }); is(r, 200, 'duplicate'); await own.post('products.php', { action: 'trash', id: r.j.id }); is(await own.post('products.php', { action: 'delete', id: r.j.id }), 200, 'an owner deletes for good');
  const P = { action: 'save', title: 'Test post', slug: 'test-post', body_md: 'Hello **there**', date: '2026-01-02', excerpt: '', description: '', cover_alt: '', video_url: '' };
  r = await ed.post('posts.php', P); is(r, 200, 'post draft'); ok(read('test-post/index.html') === null, 'a draft post has no page');
  r = await ed.post('posts.php', { ...P, id: r.j.id, revision: r.j.post.revision, publish: 1 }); h = read('test-post/index.html') ?? ''; ok(h.includes('<title>Test post') && h.includes('January 2, 2026') && h.includes('"NewsArticle"') && read('news/index.html').includes('/test-post/') && read('sitemap-news.xml').includes('/test-post/'), 'post published');
  await ed.post('posts.php', { action: 'trash', id: r.j.id }); ok(!fs.existsSync(`${DIST}/test-post`), 'post trashed'); is(await call('/api/news.php?slug=test-post'), 404, 'post 404');
  for (const slug of ['about-us', 'shop', 'api', 'product', 'x-template']) { const x = await ed.post('posts.php', { ...P, slug }); ok(x.status === 422 && x.j.errors.slug === 'reserved', `reserved post slug ${slug}`, x.text); }
  is(await ed.post('categories.php', { action: 'delete', id: cat }), 409, 'a line with products');
  const o = (await ed.get('orders.php')).j.rows[0]; r = await ed.post('orders.php', { action: 'update', id: o.id, status: 'confirmed', admin_note: 'Called' }); ok(r.j?.order.status === 'confirmed' && r.j.order.log.some((l) => l.action === 'status'), 'order status and its trail', r.text);
  sql("UPDATE enquiries SET name='=HYPERLINK(1)' ORDER BY id DESC LIMIT 1"); const csv = await ed.get('enquiries.php?csv=1'); ok(csv.text.includes("'=HYPERLINK(1)") && csv.headers.get('content-type').startsWith('text/csv'), 'CSV formulas are defused');
}

group('8 hostile names');
{
  const X = `<img src=x onerror=alert(1)>"'</script>%%NAME%%<!--slot:data-->`;
  let r = await ed.post('products.php', { ...base, name: X, slug: 'hostile', summary: X, description_md: X, highlights: [X.slice(0, 60)], specs: [{ title: X, rows: [{ label: X, value: X }] }], spec_tables: [{ title: X, head: [X, 'b'], rows: [[X, X]] }], publish: 1 }); is(r, 200, 'hostile product');
  r = await ed.post('posts.php', { action: 'save', title: X, slug: 'hostile-post', body_md: X, date: '2025-01-01', excerpt: X, description: X, cover_alt: X, video_url: '', publish: 1 }); is(r, 200, 'hostile post');
  is(await ed.post('products.php', { ...base, slug: 'bad-video', video_url: 'javascript:alert(1)' }), 422, 'a javascript: video address');
  for (const f of ['product/hostile/index.html', 'hostile-post/index.html', 'products/index.html', 'news/index.html']) { const h = read(f) ?? ''; ok(h && !h.includes('<img src=x') && !h.includes(`"'</script>`) && (h.match(/<script/g) ?? []).length === (h.match(/<\/script>/g) ?? []).length && (h.match(/id="page-data"/g) ?? []).length === 1, `${f} has no live markup`); ok(h.includes('&lt;img src=x onerror=alert(1)&gt;'), `${f} shows the text`); }
}

group('9 uploads');
{
  const pic = (w, h, f = 'jpeg') => sharp({ create: { width: w, height: h, channels: 3, background: '#d8d8d8' } })[f]().toBuffer();
  const up = (file, name, type) => ed.up('product-images.php', { action: 'upload', product_id: pid, alt: 'A test' }, file, name, type);
  const r = await up(await pic(2000, 1500), '../../evil.php', 'image/jpeg'); is(r, 200, 'a JPEG'); const b = r.j?.images[0].path_base ?? 'x';
  ok(/^\/uploads\/products\/\d+\/[0-9a-f]{16}$/.test(b) && ['480.webp', '960.webp', '1600.webp', 'og.jpg'].every((s) => fs.existsSync(`${DIST}${b}.${s}`)), 'three sizes and og.jpg', b); ok(r.j?.images[0].plate === '#d8d8d8', 'plate colour', r.j?.images[0].plate);
  const og = await sharp(`${DIST}${b}.og.jpg`).metadata(); ok(og.width === 1200 && og.height === 630, 'og size');
  ok(read('product/test-scope/index.html').includes(`${b}.480.webp`), 'the picture is on the page');
  for (const [name, file, type] of [['PHP as .jpg', Buffer.from('<?php echo 1;'), 'image/jpeg'], ['SVG', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), 'image/svg+xml'], ['GIF', Buffer.from('R0lGODlhAQABAAAAACwAAAAAAQABAAA=', 'base64'), 'image/gif'], ['9 MB', Buffer.concat([await pic(100, 100), Buffer.alloc(9 * 1048576)]), 'image/jpeg'], ['6001 px', await pic(6001, 10), 'image/jpeg']]) is(await up(file, 'a.jpg', type), 422, `${name} refused`);
  // Margins and kinds: a 300 × 200 object at 100, 500 on a 1000 × 800 ground ends up with 12 pixels (4%) around it.
  const on = (background, left = 100, top = 500, soft = 0) => { const im = sharp({ create: { width: 300, height: 200, channels: 4, background: '#203040' } }); return im.png().toBuffer().then((input) => sharp({ create: { width: 1000, height: 800, channels: 4, background } }).composite([{ input, left, top }]).png().toBuffer()).then((b) => (soft ? sharp(b).blur(soft).png().toBuffer() : b)); };
  const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 }, last = async (file, type = 'image/png') => { const x = await up(file, 'a.png', type); is(x, 200, 'a picture'); const i = x.j.images.reduce((a, c) => (c.id > a.id ? c : a)), f = `${DIST}${i.path_base}.${JSON.parse(i.widths).at(-1)}.${i.ext}`; return { ...i, alpha: (await sharp(f).stats()).isOpaque === false, corner: Math.min(...(await sharp(f).extract({ left: 0, top: 0, width: 6, height: 6 }).flatten({ background: '#ffffff' }).raw().toBuffer())) >= 253, size: `${Math.round(i.width / 8)}x${Math.round(i.height / 8)}`, px: await sharp(f).metadata() }; };
  for (const [name, file, plate, alpha, size] of [
    ['a clean cut-out', await on(CLEAR), 'none', true, '41x28'], ['an object on white', await on('#fdfdfd'), '#ffffff', false, '41x28'], ['an object on off-white', await on('#f6f7f5'), '#ffffff', false, '41x28'], ['a cut-out that touches the edge', await on(CLEAR, 0, 600), 'none', true, '41x28'],
    ['a cut-out with a soft halo', await on(CLEAR, 300, 300, 24), '#ffffff', false, null], ['a photo with its own ground', await on('#c8d0d8'), '#c8d0d8', false, '125x100'], ['an empty white picture', await sharp({ create: { width: 1000, height: 800, channels: 3, background: '#ffffff' } }).png().toBuffer(), '#ffffff', false, '125x100'],
  ]) { const i = await last(file); ok(i.plate === plate && i.alpha === alpha && (!size || i.size === size) && i.px.width === Math.min(i.width, 1600) && (i.corner || i.plate === '#c8d0d8'), name, [i.plate, i.alpha, i.width, i.height]); }
  const post = (await ed.post('posts.php', { action: 'save', title: 'Cover test', slug: 'cover-test', body_md: 'x', date: '2025-01-01', excerpt: 'x', description: 'x', cover_alt: 'x', video_url: '' })).j?.id, cover = await ed.up('posts.php', { action: 'cover', id: post }, await on('#ffffff'), 'a.png', 'image/png'); ok(cover.j?.post.cover_width === 1000 && cover.j.post.cover_height === 800, 'a post cover is never trimmed', cover.text);
  await ed.post('posts.php', { action: 'trash', id: post });
  const doc = (file, title = 'Spec Sheet') => ed.up('documents.php', { action: 'upload', product_id: pid, title, kind: 'datasheet' }, file, 'x.pdf', 'application/pdf');
  is(await doc(Buffer.from('not a pdf')), 422, 'a false PDF');
  const d = await doc(fs.readFileSync(`${DIST}/files/aemc-component-catalog.pdf`)); is(d, 200, 'a PDF'); const p = d.j?.rows[0].file_path ?? ''; ok(/^\/uploads\/docs\/[0-9a-f]{16}-spec-sheet\.pdf$/.test(p) && fs.existsSync(DIST + p), 'its name', p);
  await ed.post('documents.php', { action: 'delete', id: d.j?.rows[0].id }); ok(!fs.existsSync(DIST + p), 'deleted with its row');
  ok(!execFileSync('find', [DIST, '-newer', `${DIST}/private/build.json`, '-name', '*.php', '-not', '-path', '*/private/*'], { encoding: 'utf8' }).trim(), 'no PHP file appeared');
  await ed.post('products.php', { action: 'trash', id: pid }); await own.post('products.php', { action: 'delete', id: pid }); ok(!fs.existsSync(`${DIST}${b}.480.webp`) && !fs.existsSync(`${DIST}/uploads/products/${pid}`), 'deleting the product removes its files');
}

group('10 publisher');
{
  const B = `${DIST}/private/build.json`, orig = fs.readFileSync(B, 'utf8'), j = JSON.parse(orig), F = `${DIST}/product/640-mini/index.html`, good = fs.readFileSync(F, 'utf8');
  const state = () => JSON.parse(read('private/state/published.json')).build;
  try {
    fs.writeFileSync(B, JSON.stringify({ ...j, id: 'changed-by-the-test' })); fs.writeFileSync(F, 'stale data-render="published"');
    await call('/api/news.php'); ok(state() === 'changed-by-the-test' && fs.readFileSync(F, 'utf8') === good, 'a new build id republishes');
    fs.writeFileSync(B, JSON.stringify({ ...j, id: 'half-uploaded', templates: { ...j.templates, 'product.html': '0'.repeat(40) } })); is(await call('/api/news.php'), 200, 'the API works during an upload'); ok(state() === 'changed-by-the-test', 'a half-uploaded build is not published', state());
  } finally { fs.writeFileSync(B, orig); }
  fs.writeFileSync(F, 'broken data-render="published"'); await call('/api/health.php?deploy-check=1'); ok(fs.readFileSync(F, 'utf8') === good, 'deploy-check repairs a page'); const s = await call('/api/sync.php'); ok(s.j?.ok && s.j.build === j.id, 'sync.php', s.text);
}

group('11 closed doors');
for (const p of ['/private/config.php', '/private/lib/core.php', '/private/state/', '/private/state/published.json']) is(await call(p), 403, p);
is(await call('/api/nope.php'), 404, '/api/nope.php');

await reset(); clearMail();
console.log(bad.length ? `check:api: ${bad.length} of ${n} failed` : `check:api: ${n} checks passed`);
process.exit(bad.length ? 1 : 0);
