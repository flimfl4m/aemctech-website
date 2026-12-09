// npm run dev: keeps .dev-www/ a copy of public/api and public/private, serves it with PHP in Docker, and starts Vite.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const copy = () => { for (const d of ['api', 'private']) fs.cpSync(`${ROOT}/public/${d}`, `${ROOT}/.dev-www/${d}`, { recursive: true }); fs.copyFileSync(`${ROOT}/src/content/reserved.flat.json`, `${ROOT}/.dev-www/private/reserved.json`); };
const r = JSON.parse(fs.readFileSync(`${ROOT}/src/content/reserved.json`, 'utf8'));
fs.writeFileSync(`${ROOT}/src/content/reserved.flat.json`, JSON.stringify([...r.routes, ...Object.keys(r.stubs), ...r.system]));
fs.mkdirSync(`${ROOT}/.dev-www`, { recursive: true });
fs.writeFileSync(`${ROOT}/.dev-www/index.html`, 'Development PHP server');
copy();
for (const d of ['api', 'private']) fs.watch(`${ROOT}/public/${d}`, { recursive: true }, () => { try { copy(); } catch { /* a file mid-save */ } });
if (spawnSync('node', ['scripts/harness/serve.mjs', 'dev'], { cwd: ROOT, stdio: 'inherit' }).status) process.exit(1);
spawn('npx', ['vite', '--port', '4542', '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'inherit' }).on('exit', (c) => process.exit(c ?? 0));
