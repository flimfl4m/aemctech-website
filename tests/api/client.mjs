// What the API checks share: requests, captured mail, the database, an admin session.
import fs from 'node:fs';
import path from 'node:path';
export { reset, sql } from '../../scripts/db-reset.mjs';

export const ROOT = path.resolve(import.meta.dirname, '../..'), BASE = process.env.BASE ?? 'http://127.0.0.1:4540';
export const DIST = `${ROOT}/dist`, MAIL = `${ROOT}/qa/mail/capture.eml`;
export const read = (f) => (fs.existsSync(`${DIST}/${f}`) ? fs.readFileSync(`${DIST}/${f}`, 'utf8') : null);

/** @param {string} url @param {any} o */
export async function call(url, o = {}) {
  let { method = 'GET', json, form, body, headers = {}, redirect = 'manual' } = o;
  if (json !== undefined) { body = JSON.stringify(json); headers = { 'Content-Type': 'application/json', ...headers }; method = 'POST'; }
  if (form) { body = form; method = 'POST'; }
  const r = await fetch(BASE + url, { method, body, headers, redirect });
  const text = await r.text();
  let j = null; try { j = JSON.parse(text); } catch { /* not JSON */ }
  return { status: r.status, j, text, headers: r.headers };
}
/** Captured mail, decoded: [{ headers: {to, from, …}, body }]. */
export function mails() {
  const raw = fs.existsSync(MAIL) ? fs.readFileSync(MAIL, 'utf8') : '';
  return raw.split(/^=====MESSAGE=====.*\r?\n/m).slice(1).map((m) => {
    const cut = /\r?\n\r?\n/.exec(m), head = m.slice(0, cut.index).replace(/\r?\n[ \t]+/g, ' '), headers = {};
    for (const l of head.split(/\r?\n/)) { const i = l.indexOf(':'); if (i > 0) headers[l.slice(0, i).toLowerCase()] = l.slice(i + 1).trim().replace(/\?=\s+=\?/g, '?==?').replace(/=\?UTF-8\?B\?([^?]*)\?=/g, (_, b) => Buffer.from(b, 'base64').toString('utf8')); }
    const body = Buffer.from(m.slice(cut.index + cut[0].length).replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))), 'latin1').toString('utf8');
    return { headers, body };
  });
}
export const clearMail = () => fs.writeFileSync(MAIL, '');

/** A signed-in admin: get(url) and post(url, body). */
export class Admin {
  cookie = ''; csrf = '';
  async req(url, o = {}) {
    const r = await call(`/api/admin/${url}`, { ...o, headers: { Cookie: this.cookie, ...(o.json !== undefined || o.form ? { Origin: BASE, 'X-CSRF-Token': this.csrf } : {}), ...o.headers } });
    const c = /aemc_admin=([0-9a-f]{64})/.exec(r.headers.get('set-cookie') ?? ''); if (c) this.cookie = `aemc_admin=${c[1]}`;
    if (r.j?.csrf) this.csrf = r.j.csrf;
    return r;
  }
  get = (url) => this.req(url);
  post = (url, json, headers) => this.req(url, { json, headers });
  up = (url, fields, file, name, type = 'application/octet-stream') => { const f = new FormData(); for (const [k, v] of Object.entries(fields)) f.append(k, String(v)); f.append('file', new Blob([file], { type }), name); return this.req(url, { form: f }); };
}
export const OWNER = { name: 'Test Owner', email: 'owner@example.com', password: 'a-long-test-password' };
export async function setup() {
  await call('/api/admin/session.php');
  const token = read('private/state/setup-token.txt').trim(), a = new Admin(), r = await a.post('setup.php', { token, ...OWNER });
  return { a, r, token };
}
