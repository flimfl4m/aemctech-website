// npm run check:php: php -l on every PHP file with this computer's PHP and with 8.1, then tests/php/ in the harness.
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const files = execFileSync('find', ['public/api', 'public/private', 'scripts', 'tests/php', '-name', '*.php', '-not', '-path', '*/logs/*'], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n').sort();
let bad = 0;
const lint = (label, cmd, args) => {
  const r = spawnSync(cmd, [...args, 'sh', '-c', 'for f in "$@"; do php -d display_errors=1 -l "$f" || exit 1; done', 'sh', ...files], { cwd: ROOT, encoding: 'utf8' });
  const ok = r.status === 0 && !/Deprecated|Warning/.test(r.stdout);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${files.length} files, ${label}`);
  if (!ok) { bad++; console.log((r.stdout ?? '') + (r.stderr ?? '')); }
};
lint('host PHP', 'env', []);
const box = ['run', '--rm', '--name', 'aemc-lint', '--network', 'none', '-v', `${ROOT}:/app:ro`, '-w', '/app', '--entrypoint', ''];
lint('PHP 8.1', 'docker', [...box, 'aemc-harness']);
const t = spawnSync('docker', [...box, 'aemc-harness', 'php', 'tests/php/run.php'], { cwd: ROOT, encoding: 'utf8' });
console.log((t.stdout + t.stderr).trim());
process.exit(bad || t.status ? 1 : 0);
