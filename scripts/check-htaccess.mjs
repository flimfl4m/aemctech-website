// npm run check:htaccess: the real .htaccess under Apache with PHP 8.1 (container aemc-apache, port 4544), on a throwaway copy of dist/.
// Also the two cases the preview can't show: a site folder PHP can't write to, and the site still working then.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), COPY = `${ROOT}/.htaccess-check`, BASE = 'http://127.0.0.1:4544';
const docker = (...a) => execFileSync('docker', a, { cwd: ROOT, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' });
const quiet = (...a) => spawnSync('docker', a, { stdio: 'ignore' });
const clean = () => { quiet('rm', '-f', 'aemc-apache'); if (fs.existsSync(COPY)) { quiet('run', '--rm', '--name', 'aemc-clean', '--network', 'none', '-v', `${COPY}:/c`, '--entrypoint', '', 'aemc-harness', 'sh', '-c', 'find /c -mindepth 1 -delete'); fs.rmSync(COPY, { recursive: true, force: true }); } };
let n = 0, bad = 0;
const ok = (v, what) => { n++; if (!v) { bad++; console.log(`FAIL ${what}`); } };
const get = async (p, o = {}) => { const r = await fetch(BASE + p, { redirect: 'manual', ...o }); return { s: r.status, h: r.headers, t: await r.text() }; };

clean();
if (spawnSync('docker', ['image', 'inspect', 'aemc-apache-img'], { stdio: 'ignore' }).status !== 0) docker('build', '--network', 'host', '-t', 'aemc-apache-img', '-f', 'scripts/harness/Dockerfile.apache', 'scripts/harness');
fs.cpSync(`${ROOT}/dist`, COPY, { recursive: true, filter: (s) => !/dist\/(product|uploads|private\/state)(\/|$)/.test(s) });
execFileSync('chmod', ['-R', 'a+rwX', COPY]);
try {
  docker('run', '-d', '--name', 'aemc-apache', '--network', 'aemctech-web_default', '-p', '127.0.0.1:4544:80', '-v', `${COPY}:/var/www/html`, 'aemc-apache-img');
  for (let i = 0; i < 40; i++) { try { if ((await get('/api/health.php')).s === 200) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 500)); }
  const health = await get('/api/health.php?deploy-check=1');
  ok(health.s === 200 && JSON.parse(health.t).db === true, `health ${health.s} ${health.t}`);
  const home = await get('/');
  ok(home.s === 200 && home.t.includes('data-path="/"') && home.h.get('x-content-type-options') === 'nosniff' && home.h.get('referrer-policy') === 'strict-origin-when-cross-origin', 'home and its headers');
  const about = await get('/about-us/');
  ok(about.s === 200 && about.t.includes('data-path="/about-us/"'), 'a deep link has its own page');
  ok((await get('/about-us/index.html')).h.get('cache-control') === 'no-cache', 'HTML is revalidated');
  const js = /\/assets\/main-[\w-]+\.js/.exec(home.t)[0], a = await get(js);
  ok(a.s === 200 && /immutable/.test(a.h.get('cache-control')) && /javascript/.test(a.h.get('content-type')), 'hashed files cache for a year');
  for (const p of ['/private/config.php', '/private/lib/core.php', '/private/state/', '/private/build.json', '/private/templates/product.html', '/private/']) ok((await get(p)).s === 403, `${p} is closed`);
  ok((await get('/api/nope.php')).s === 404, '/api/nope.php is 404');
  ok((await get('/api/admin/session.php')).s === 200, 'the admin API answers');
  ok((await get('/api/')).s !== 200 && (await get('/assets/')).s !== 200, 'no folder listings');
  const unknown = await get('/no-such-page/');
  ok(unknown.s === 200 && unknown.t.includes('data-path="/"'), 'an unknown address gets the home file, for the guard to move on');
  ok((await get('/product/640-mini/')).t.includes('data-path="/product/640-mini/"'), 'PHP as www-data published the products');
  ok((await get('/product/640-mini')).s === 301, 'Apache adds the missing slash');
  ok((await get('/api/enquiry.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).s === 422, 'a form answers under Apache');

  // The folder goes read-only: nothing can be published, everything else works.
  docker('exec', 'aemc-apache', 'sh', '-c', 'rm -rf /var/www/html/product /var/www/html/private/state && chown -R root:root /var/www/html && chmod -R go-w /var/www/html');
  ok((await get('/api/health.php')).s === 200, 'read-only: health');
  const cat = await get('/api/catalog.php');
  ok(cat.s === 200 && cat.t.includes('640-mini'), 'read-only: the catalogue API');
  ok((await get('/api/product.php?slug=640-mini')).s === 200, 'read-only: the product API, which the fallback uses');
  ok((await get('/product/640-mini/')).t.includes('data-path="/"'), 'read-only: no product file, so the app falls back');
  const st = docker('exec', '-u', 'www-data', '-w', '/var/www/html/api', 'aemc-apache', 'php', '-r', "define('PRIVATE_DIR', '/var/www/html/private'); require PRIVATE_DIR . '/lib/core.php'; $_SERVER['SCRIPT_FILENAME'] = '/var/www/html/api/x.php'; $_SERVER['SCRIPT_NAME'] = '/api/x.php'; echo json_encode(['r' => Publisher::afterChange(), 's' => Publisher::status()]);");
  ok(/"r":"not_writable"/.test(st) && /"available":false/.test(st), `read-only: the dashboard is told (${st.slice(0, 160)})`);
} finally { clean(); }
console.log(`check:htaccess: ${n - bad} of ${n} passed`);
process.exit(bad ? 1 : 0);
