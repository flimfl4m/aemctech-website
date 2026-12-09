// npm run db:reset: the local database back to schema.sql + seed.sql. Needs `npm run db:up`. If the preview is running, its pages follow.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), BASE = process.env.BASE ?? 'http://127.0.0.1:4540', DB = process.env.AEMC_DB ?? 'aemctech';
export const sql = (text) => execFileSync('docker', ['exec', '-i', 'aemc-db', 'mariadb', '--default-character-set=utf8mb4', '-N', '-B', '-uaemctech', '-plocal-only', DB], { input: text, encoding: 'utf8', maxBuffer: 1e8 }).trim();
export async function reset() {
  const tables = sql('SHOW TABLES').split('\n').filter(Boolean);
  sql(`SET FOREIGN_KEY_CHECKS = 0;${tables.map((t) => `DROP TABLE \`${t}\`;`).join('')}`);
  sql(fs.readFileSync(`${ROOT}/database/schema.sql`, 'utf8') + fs.readFileSync(`${ROOT}/database/seed.sql`, 'utf8'));
  fs.rmSync(`${ROOT}/dist/private/state/setup-token.txt`, { force: true });
  fs.rmSync(`${ROOT}/dist/uploads`, { recursive: true, force: true });
  await fetch(`${BASE}/api/health.php?deploy-check=1`).catch(() => {});
}
if (process.argv[1] === import.meta.filename) { await reset(); console.log(`database reset: ${sql('SELECT COUNT(*) FROM products')} products, ${sql('SELECT COUNT(*) FROM posts')} posts`); }
