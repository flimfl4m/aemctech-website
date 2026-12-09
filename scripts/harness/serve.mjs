// Starts a harness container: node scripts/harness/serve.mjs [preview|dev]. Used by `npm run preview` and `npm run dev`.
// AEMC_NAME and PORT in the environment run a second container under another name and port, leaving the database alone.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const mode = process.argv[2] ?? 'preview';
const cfg = { preview: { name: process.env.AEMC_NAME ?? 'aemc-php', port: process.env.PORT ?? '4540', dir: 'dist' }, dev: { name: 'aemc-dev-php', port: '4541', dir: '.dev-www' } }[mode];
const run = (cmd, args, opt = {}) => execFileSync(cmd, args, { cwd: ROOT, stdio: 'inherit', ...opt });

fs.mkdirSync(`${ROOT}/qa/mail`, { recursive: true });
if (spawnSync('docker', ['image', 'inspect', 'aemc-harness'], { stdio: 'ignore' }).status !== 0) run('docker', ['build', '--network', 'host', '-t', 'aemc-harness', 'scripts/harness']);
if (!process.env.AEMC_NAME) run('docker', ['compose', 'up', '-d', '--wait-timeout', '60'], { stdio: 'ignore' });
spawnSync('docker', ['rm', '-f', cfg.name], { stdio: 'ignore' });
run('docker', ['run', '-d', '--name', cfg.name, '--restart', 'unless-stopped', '--network', 'aemctech-web_default', '-p', `127.0.0.1:${cfg.port}:8080`,
  '-v', `${ROOT}/${cfg.dir}:/site`, '-v', `${ROOT}/scripts/dev-router.php:/dev-router.php:ro`, '-v', `${ROOT}/qa/mail:/mail`,
  'aemc-harness', 'php', '-S', '0.0.0.0:8080', '-t', '/site', '/dev-router.php'], { stdio: 'ignore' });

const url = `http://127.0.0.1:${cfg.port}`;
for (let i = 0; i < 60; i++) {
  try {
    const r = await fetch(`${url}/api/health.php?deploy-check=1`);
    const j = await r.json();
    if (j.ok) { console.log(`${cfg.name}: ${url}/  ${JSON.stringify(j)}`); process.exit(0); }
  } catch { /* not up yet */ }
  await new Promise((r) => setTimeout(r, 1000));
}
console.error(`${cfg.name} did not become healthy: docker logs ${cfg.name}`);
process.exit(1);
