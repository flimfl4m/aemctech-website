// Fails the build if anything Deploy or the host relies on is untrue, then writes private/build.json.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), DIST = `${ROOT}/dist`;
const bad = [];
const must = (ok, msg) => { if (!ok) bad.push(msg); };
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
const { templates, reserved } = JSON.parse(read(`${DIST}/private/reserved.tmp.json`));
fs.rmSync(`${DIST}/private/reserved.tmp.json`);
const r = JSON.parse(read(`${ROOT}/src/content/reserved.json`));

for (const p of ['', 'about-us/', 'products/', 'oled-displays/', 'flcos-displays/', 'next-level-media-processors/', 'engineering/', 'markets/', 'news/', 'contact-us/', 'cart/', 'checkout/', '404/', 'admin/', ...Object.keys(r.stubs).map((s) => `${s}/`)]) must(fs.existsSync(`${DIST}/${p}index.html`), `missing ${p}index.html`);
for (const [f, ref] of [['dist/.htaccess', 'public.htaccess'], ['dist/private/.htaccess', 'private.htaccess'], ['scripts/dev-router.php', 'dev-router.php'], ['dist/private/config.example.php', 'config.example.php']]) must(read(`${ROOT}/${f}`) === read(`${ROOT}/scripts/fixtures/${ref}`) && read(`${ROOT}/${f}`), `${f} differs from pack section 6`);
for (const f of ['api/bootstrap.php', 'api/health.php', 'api/enquiry.php', 'private/lib/core.php']) must(fs.existsSync(`${DIST}/${f}`), `missing ${f}`);
const config = read(`${DIST}/private/config.php`);
if (config) must(!/DATABASE-|OWNER-EMAIL|@DOMAIN|\/\/DOMAIN|BUSINESS-NAME|your_|changeme|placeholder|xxx|\*\*\*/i.test(config), 'private/config.php holds a placeholder value');
else console.warn('postbuild: no private/config.php. Copy config.example.php and fill it in before a deploy.');

const all = [];
(function walk(d) { for (const e of fs.readdirSync(`${DIST}/${d}`, { withFileTypes: true })) { const p = `${d}${e.name}`; if (e.isDirectory()) walk(`${p}/`); else all.push(p); } })('');
for (const f of all) {
  must(!/\.(br|gz|map)$/.test(f), `${f} must not ship`);
  must(/^[\x21-\x7e]+$/.test(f), `${f}: not a plain ASCII name`);
  must(!/^(uploads|product)\//.test(f) && !f.startsWith('private/state/') && !/\.log$/.test(f), `${f}: a runtime file is in the build`);
}
const noindex = (f) => /<meta name="robots" content="noindex/.test(read(`${DIST}/${f}`));
for (const p of ['404', 'admin', 'cart', 'checkout']) must(noindex(`${p}/index.html`), `/${p}/ lacks noindex`);
must(!noindex('index.html'), '/ carries noindex');
for (const n of Object.keys(r.stubs)) must(reserved.includes(n), `${n} is not reserved`);
if (bad.length) { console.error(`postbuild: ${bad.length} problem(s)\n  ${bad.join('\n  ')}`); process.exit(1); }

const hash = (f) => crypto.createHash('sha1').update(fs.readFileSync(`${DIST}/${f}`)).digest('hex');
const id = crypto.createHash('sha1').update(all.filter((f) => f !== 'private/config.php').sort().map((f) => `${f} ${hash(f)}`).join('\n')).digest('hex');
fs.writeFileSync(`${DIST}/private/build.json`, JSON.stringify({ id, templates: Object.fromEntries(templates.map((t) => [t, hash(`private/templates/${t}`)])), reserved }, null, 1));
console.log(`postbuild: ${all.length + 1} files, build ${id.slice(0, 10)}`);
